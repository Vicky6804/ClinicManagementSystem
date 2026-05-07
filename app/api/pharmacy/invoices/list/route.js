import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const query = `
      SELECT 
        b.Bill_id, 
        p.Patient_id,
        p.Name as PatientName, 
        b.Status, 
        b.Bill_date, 
        b.Total_amt as BillValue, 
        b.Amt_paid as Amount,
        pay.Payment_id,
        pay.Payment_method as Type
      FROM bills b
      LEFT JOIN patients p ON b.Patient_id = p.Patient_id
      LEFT JOIN payment pay ON b.Bill_id = pay.Bill_id
      ORDER BY b.Bill_date DESC, b.Bill_id DESC
    `;

    const [rows] = await db.query(query);
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 });
  }
}

// UPDATE Invoice (Handle Edit with Items)
export async function PUT(req) {
  try {
    const body = await req.json();
    
    // Destructure the payload sent from frontend saveEdit()
    const { Bill_id, Patient_id, PatientName, Status, Type, billedItems } = body;

    if (!Bill_id) {
      return NextResponse.json({ error: "Bill ID required" }, { status: 400 });
    }

    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // 1. Recalculate Totals based on the new Item List (Server-side calculation)
      let totalBase = 0;
      
      const processedItems = (billedItems || []).map(item => {
        const qty = parseFloat(item.quantity) || 0;
        const price = parseFloat(item.unitPrice) || 0;
        const lineTotal = qty * price;
        
        totalBase += lineTotal;
        
        return {
          ...item,
          qty,
          price,
          lineTotal
        };
      });

      const taxAmount = totalBase * 0.15; // 15% Tax
      const finalAmount = totalBase + taxAmount;

      // 2. Update BILLS Table (Status, Totals)
      await connection.query(
        `UPDATE bills SET Status = ?, Total_amt = ?, Amt_paid = ? WHERE Bill_id = ?`,
        [Status, totalBase, finalAmount, Bill_id]
      );

      // 3. Update PAYMENT Table (Method, Amount)
      await connection.query(
        `UPDATE payment SET Payment_method = ?, Amt = ? WHERE Bill_id = ?`,
        [Type, finalAmount, Bill_id]
      );

      // 4. Update Patient Name (Optional)
      if (Patient_id && PatientName) {
        await connection.query(
          `UPDATE patients SET Name = ? WHERE Patient_id = ?`,
          [PatientName, Patient_id]
        );
      }

      // 5. Update BILL ITEMS (Delete Old -> Insert New)
      // This ensures the database matches exactly what is in the edit modal
      await connection.query('DELETE FROM bill_items WHERE Bill_id = ?', [Bill_id]);

      for (const item of processedItems) {
        await connection.query(
          `INSERT INTO bill_items 
           (Bill_id, Item_type, Ref_id, Description, Quantity, Unit_price, Total_price)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            Bill_id,
            item.Form || 'tablet',               // Item_type
            item.productId || item.Product_id || null, // Ref_id (Product ID from dropdown)
            item.ProductName || null,            // Description (Name if manual)
            item.qty,                            // Quantity
            item.price,                          // Unit_price
            item.lineTotal                       // Total_price
          ]
        );
      }

      await connection.commit();
      return NextResponse.json({ message: "Invoice updated successfully" });

    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query('DELETE FROM payment WHERE Bill_id = ?', [id]);
    await connection.query('DELETE FROM bill_items WHERE Bill_id = ?', [id]);
    await connection.query('DELETE FROM bills WHERE Bill_id = ?', [id]);
    await connection.commit();
    return NextResponse.json({ message: "Deleted" });
  } catch (error) {
    await connection.rollback();
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  } finally {
    connection.release();
  }
}