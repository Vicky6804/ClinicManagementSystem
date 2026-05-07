import { db } from "@/lib/db";
import { NextResponse } from "next/server";

const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;

export async function PUT(req) {
  if (!checkKey(req)) return new NextResponse("Unauthorized", { status: 401 });

  let connection;
  try {
    const body = await req.json();
    const { Po_id, Status } = body; 

    if (!Po_id || Status !== 'delivered') {
      return NextResponse.json({ message: "Invalid Request" }, { status: 400 });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    // FIXED QUERY: Added JOIN to fetch Vendor_id from purchase_orders table
    const [items] = await connection.query(
      `SELECT poi.Product_id, po.Vendor_id, poi.Quantity_ordered, poi.Unit_cost 
       FROM purchase_orders_items poi
       JOIN purchase_orders po ON poi.Po_id = po.Po_id
       WHERE poi.Po_id = ?`, 
      [Po_id]
    );

    if (items.length === 0) throw new Error("PO Item not found");
    const item = items[0];

    const totalCost = item.Unit_cost * item.Quantity_ordered;
    const tempBatchNum = `PENDING-PO-${Po_id}`;

    await connection.query(
      `INSERT INTO product_batches 
      (Product_id, Vendor_id, Batch_num, Exp_date, Quantity_on_hand, Purchase_cost, Received_date) 
      VALUES (?, ?, ?, NULL, ?, ?, NOW())`,
      [item.Product_id, item.Vendor_id, tempBatchNum, item.Quantity_ordered, totalCost]
    );

    await connection.query(
      "UPDATE purchase_orders SET Status = 'delivered' WHERE Po_id = ?", 
      [Po_id]
    );

    await connection.commit();
    return NextResponse.json({ message: "Delivered & Batch Entry Created" });

  } catch (error) {
    if (connection) await connection.rollback();
    console.error("Deliver Error:", error);
    return NextResponse.json({ message: "Failed to update status" }, { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}