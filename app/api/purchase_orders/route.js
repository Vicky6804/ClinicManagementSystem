import { db } from "@/lib/db";
import { NextResponse } from "next/server";

const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;

// GET: Fetch orders
export async function GET(req) {
  try {
    const connection = await db.getConnection();
    const query = `
      SELECT 
        po.Po_id, 
        po.Order_date, 
        po.Expected_delivery, 
        po.Status,
        v.Name as Vendor_Name,
        vp.Product_Name as Product_Name, -- Fetch name from the linked Vendor Product
        poi.Quantity_ordered
      FROM purchase_orders po
      JOIN vendors v ON po.Vendor_id = v.Vendor_id
      LEFT JOIN vendor_products vp ON po.Vendor_product_id = vp.Vendor_product_id
      JOIN purchase_orders_items poi ON po.Po_id = poi.Po_id
      ORDER BY po.Po_id DESC
    `;
    const [rows] = await connection.query(query);
    connection.release();
    return NextResponse.json(rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to fetch orders" }, { status: 500 });
  }
}

// POST: Create Order
export async function POST(req) {
  if (!checkKey(req)) return new NextResponse("Unauthorized", { status: 401 });

  let connection;
  try {
    const body = await req.json();
    const { 
      Vendor_product_id, // We receive the Vendor Product ID
      Quantity, 
      Expected_delivery 
    } = body;

    connection = await db.getConnection();
    await connection.beginTransaction();

    // 1. Fetch details from vendor_products table
    const [vpRows] = await connection.query(
      "SELECT * FROM vendor_products WHERE Vendor_product_id = ?", 
      [Vendor_product_id]
    );

    if (vpRows.length === 0) {
      throw new Error("Invalid Vendor Product ID");
    }
    const vp = vpRows[0];

    // 2. Check if Internal Product exists (Mapping Vendor Product -> Internal Product)
    let [productRows] = await connection.query("SELECT Product_id FROM products WHERE Name = ?", [vp.Product_Name]);
    let productId;

    if (productRows.length > 0) {
      productId = productRows[0].Product_id;
    } else {
      // Create new internal product if it doesn't exist
      const [newProd] = await connection.query(
        "INSERT INTO products (Name, Manufacturer, Form, Strength, Unit_price, Description, Reorder_level) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [vp.Product_Name, vp.Manufacturer, vp.Form, vp.Strength, vp.Price, vp.Description || "Pending Order", 0]
      );
      productId = newProd.insertId;
    }

    // 3. Create Purchase Order Header (With Vendor_product_id)
    const [poResult] = await connection.query(
      `INSERT INTO purchase_orders 
      (Vendor_id, Vendor_product_id, Order_date, Expected_delivery, Status) 
      VALUES (?, ?, NOW(), ?, ?)`,
      [vp.Vendor_id, Vendor_product_id, Expected_delivery, "ordered"] 
    );
    const poId = poResult.insertId;

    // 4. Create Purchase Order Item
    // We still need the item row to track Quantity, Internal Product ID, and later Receiving logic
    await connection.query(
      `INSERT INTO purchase_orders_items 
      (Po_id, Product_id, Quantity_ordered, Unit_cost, Quantity_received) 
      VALUES (?, ?, ?, ?, ?)`,
      [poId, productId, Quantity, vp.Price, 0]
    );

    await connection.commit();
    return NextResponse.json({ message: "Order Created" }, { status: 201 });

  } catch (error) {
    if (connection) await connection.rollback();
    console.error(error);
    return NextResponse.json({ message: "Failed to create order: " + error.message }, { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}

// DELETE: (Unchanged)
export async function DELETE(req) {
  const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;
  if (!checkKey(req)) return new Response("Unauthorized", { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return new Response(JSON.stringify({ message: "Po_id is required" }), { status: 400 });

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    await connection.query(`DELETE FROM purchase_orders_items WHERE Po_id = ?`, [id]);
    await connection.query(`DELETE FROM purchase_orders WHERE Po_id = ?`, [id]);
    await connection.commit();
    return Response.json({ message: "Purchase order and its items deleted successfully" });
  } catch (err) {
    if (connection) await connection.rollback();
    console.error(err);
    return new Response(JSON.stringify({ message: "Failed to delete purchase order", error: err.message }), { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}