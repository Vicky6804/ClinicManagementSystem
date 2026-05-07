import { createCrudHandlers } from "../utils/handlerFactory";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// 1. Handlers for POST and PUT
const handlers = createCrudHandlers('products', 'Product_id');
export const { POST, PUT } = handlers;

// 2. Smart GET (Handles both Inventory and Product Master List)
export async function GET(req) {
  let connection;
  try {
    connection = await db.getConnection();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type'); // Check if we want 'inventory'

    let query;

    if (type === 'inventory') {
      // --- SCENARIO A: Fetch Inventory (Batches, Expiry, Stock) ---
      // Used by: Inventory Page
      query = `
        SELECT 
          p.Name as Product_Name,
          p.Manufacturer,
          p.Form,
          p.Strength,
          p.Unit_price as Price,
          pb.Quantity_on_hand as Stock,
          pb.Batch_num as Batch,
          pb.Exp_date as Expiry
        FROM product_batches pb
        JOIN products p ON pb.Product_id = p.Product_id
        WHERE pb.Quantity_on_hand > 0
        ORDER BY pb.Exp_date ASC
      `;
    } else {
      // --- SCENARIO B: Fetch Product Definitions ---
      // Used by: Manage Products Page
      query = `
        SELECT 
          Product_id,
          Name,
          Description,
          Manufacturer,
          Form,
          Strength,
          Unit_price,
          Reorder_level
        FROM products
        ORDER BY Name ASC
      `;
    }

    const [rows] = await connection.query(query);
    return NextResponse.json(rows);

  } catch (error) {
    console.error("Database Error:", error);
    return NextResponse.json({ message: "Failed to fetch data", error: error.message }, { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}

// 3. DELETE (Same as before)
export async function DELETE(req) {
  const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;
  // if (!checkKey(req)) return NextResponse.json({ message: "Unauthorized" }, { status: 401 }); // Uncomment if needed

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ message: "Product_id is required" }, { status: 400 });

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    await connection.query("DELETE FROM stock_ledger WHERE Product_id = ?", [id]);
    await connection.query("DELETE FROM product_batches WHERE Product_id = ?", [id]);
    await connection.query("DELETE FROM products WHERE Product_id = ?", [id]);
    await connection.commit();
    return NextResponse.json({ message: "Product deleted successfully" });
  } catch (err) {
    if (connection) await connection.rollback();
    return NextResponse.json({ message: "Failed to delete", error: err.message }, { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}