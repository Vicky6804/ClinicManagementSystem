import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(req) {
  const { billId } = await req.json();
  
  if (!billId) return NextResponse.json({ error: "Bill ID required" }, { status: 400 });

  const connection = await db.getConnection();

  try {
    // 1. Fetch Patient Details
    const [patientRows] = await connection.query(`
      SELECT 
        p.Name, p.Address, p.Phn_no, p.Gender, p.DOB,
        v.BP, v.Weight,
        pv.Diagnosis,
        d.Specialization
      FROM bills b
      JOIN patients p ON b.Patient_id = p.Patient_id
      LEFT JOIN patient_visit pv ON b.Encounter_id = pv.Encounter_id
      LEFT JOIN initial_vitals v ON b.Encounter_id = v.Encounter_id
      LEFT JOIN doctors d ON pv.Doctor_id = d.Doctor_id
      WHERE b.Bill_id = ?
    `, [billId]);

    if (patientRows.length === 0) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const patientData = patientRows[0];

    // Calculate Age
    let age = "";
    if (patientData.DOB) {
      const diff = Date.now() - new Date(patientData.DOB).getTime();
      age = Math.abs(new Date(diff).getUTCFullYear() - 1970);
    }

    // 2. Fetch Bill Items (UPDATED)
    // - Added prod.Product_id (Critical for Edit Dropdown logic)
    // - Added bi.Unit_price (Critical for Price field to not be 0)
    // - Added COALESCE for ProductName to handle manual items vs db items
    const [itemRows] = await connection.query(`
      SELECT 
        prod.Product_id,
        COALESCE(prod.Name, bi.Description) as ProductName, 
        prod.Form, 
        prod.Strength,
        bi.Quantity,
        bi.Unit_price,
        pf.morning, pf.afternoon, pf.evening, pf.night
      FROM bill_items bi
      JOIN bills b ON bi.Bill_id = b.Bill_id
      LEFT JOIN products prod ON bi.Ref_id = prod.Product_id
      LEFT JOIN prescriptions pr ON b.Encounter_id = pr.Encounter_id
      LEFT JOIN prescription_items pi ON pr.Prescription_id = pi.Prescription_id AND pi.Product_id = prod.Product_id
      LEFT JOIN prescription_frequency pf ON pi.frequency_id = pf.id
      WHERE bi.Bill_id = ?
    `, [billId]);

    const formattedData = {
      patient: {
        ...patientData,
        Age: age
      },
      items: itemRows
    };

    return NextResponse.json(formattedData);

  } catch (error) {
    console.error("Print Data Fetch Error:", error);
    return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 });
  } finally {
    connection.release();
  }
}