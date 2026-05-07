import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(req) {
  const body = await req.json();
  const { invoiceType, patientId, paymentType, otherPatientDetails, billedItems } = body;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    let finalPatientId = patientId;
    let finalEncounterId = null;

    // 1. Determine Patient & Encounter
    if (invoiceType === "Doctor prescription") {
       // Get Encounter ID associated with the patient's last prescription
       const [rows] = await connection.query(`
         SELECT pv.Encounter_id 
         FROM prescriptions pr
         JOIN patient_visit pv ON pr.Encounter_id = pv.Encounter_id
         WHERE pr.Patient_id = ? ORDER BY pr.Presc_date_time DESC LIMIT 1
       `, [patientId]);
       
       if(rows.length > 0) finalEncounterId = rows[0].Encounter_id;
    } 
    else {
      // Create New Patient
      const { name, phone, email, gender, address } = otherPatientDetails;
      const [res] = await connection.query(`
        INSERT INTO patients (Name, Phn_no, Email, Gender, Address, Created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
      `, [name, phone, email, gender, address]);
      finalPatientId = res.insertId;
    }

    // 2. Calculate Totals from the "billedItems" array sent by frontend
    // We trust the frontend 'quantity' because the user edited it.
    let totalBase = 0;
    
    // Recalculate line totals to be safe
    const finalItems = billedItems.map(item => {
      // Ensure values are numbers
      const unitPrice = parseFloat(item.unitPrice || 0);
      const quantity = parseInt(item.quantity || 0);
      const lineTotal = unitPrice * quantity;
      
      totalBase += lineTotal;
      return { ...item, unitPrice, quantity, lineTotal };
    });

    const tax = totalBase * 0.15; // 15% Tax
    const finalAmt = totalBase + tax;
    const date = new Date().toISOString().slice(0, 10);

    // 3. Insert Bill
    const [billRes] = await connection.query(`
      INSERT INTO bills (Patient_id, Encounter_id, Bill_date, Total_amt, Amt_paid, Status)
      VALUES (?, ?, ?, ?, ?, 'Paid')
    `, [finalPatientId, finalEncounterId, date, totalBase, finalAmt]);

    // --- FIX: Removed the undefined 'billResult' variable ---
    const billId = billRes.insertId; 

    // 4. Insert Items
    for (const item of finalItems) {
      // Added 'Description' column back to match your original schema logic
      await connection.query(`
        INSERT INTO bill_items (Bill_id, Item_type, Ref_id, Description, Quantity, Unit_price, Total_price)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [
        billId, 
        item.form,       // Matches frontend key
        item.productId,  // Matches frontend key
        null,            // Description is null
        item.quantity, 
        item.unitPrice, 
        item.lineTotal
      ]);
    }

    // 5. Payment
    await connection.query(`
      INSERT INTO payment (Bill_id, Amt, Payment_method, Payment_date)
      VALUES (?, ?, ?, ?)
    `, [billId, finalAmt, paymentType, date]);

    await connection.commit();
    return NextResponse.json({ success: true, billId });

  } catch (error) {
    await connection.rollback();
    console.error("Create Invoice Error:", error);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  } finally {
    connection.release();
  }
}