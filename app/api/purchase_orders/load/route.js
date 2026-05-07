import { db } from "@/lib/db";
import { NextResponse } from "next/server";

const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;

export async function POST(req) {
  if (!checkKey(req)) return new NextResponse("Unauthorized", { status: 401 });

  let connection;
  try {
    const body = await req.json();
    const { Po_id, Batch_num, Exp_date } = body; 

    if (!Po_id || !Batch_num || !Exp_date) {
      return NextResponse.json({ message: "Missing Batch or Expiry details" }, { status: 400 });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const tempBatchNum = `PENDING-PO-${Po_id}`;

    // 1. Try to update the pending batch created by the "Deliver" step
    const [updateResult] = await connection.query(
      `UPDATE product_batches 
       SET Batch_num = ?, Exp_date = ? 
       WHERE Batch_num = ?`,
      [Batch_num, Exp_date, tempBatchNum]
    );

    // 2. Fallback: If no pending batch found (e.g., manual entry or old order), Create a new one.
    if (updateResult.affectedRows === 0) {
      const [items] = await connection.query(
        `SELECT poi.Product_id, po.Vendor_id, poi.Quantity_ordered, poi.Unit_cost 
         FROM purchase_orders_items poi
         JOIN purchase_orders po ON poi.Po_id = po.Po_id
         WHERE poi.Po_id = ?`, 
        [Po_id]
      );

      if(items.length > 0) {
        const item = items[0];
        const totalCost = item.Unit_cost * item.Quantity_ordered;
        
        await connection.query(
            `INSERT INTO product_batches 
            (Product_id, Vendor_id, Batch_num, Exp_date, Quantity_on_hand, Purchase_cost, Received_date) 
            VALUES (?, ?, ?, ?, ?, ?, NOW())`,
            [item.Product_id, item.Vendor_id, Batch_num, Exp_date, item.Quantity_ordered, totalCost]
        );
      }
    }

    // 3. Update Status 
    await connection.query("UPDATE purchase_orders SET Status = 'received' WHERE Po_id = ?", [Po_id]);

    // 4. Update PO Items history
    // FIXED: Directly set Quantity_received = Quantity_ordered without a subquery
    await connection.query(
      `UPDATE purchase_orders_items 
       SET Quantity_received = Quantity_ordered, Batch_number = ?, Expiry_date = ? 
       WHERE Po_id = ?`, 
      [Batch_num, Exp_date, Po_id]
    );

    await connection.commit();
    return NextResponse.json({ message: "Stock Loaded Successfully" });

  } catch (error) {
    if (connection) await connection.rollback();
    console.error("Load Error:", error);
    return NextResponse.json({ message: error.message }, { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}