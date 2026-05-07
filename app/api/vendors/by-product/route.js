import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get("name");

  if (!name) return NextResponse.json([], { status: 400 });

  let connection;
  try {
    connection = await db.getConnection();
    
    // CRITICAL FIX: Added vp.Vendor_product_id to the SELECT list
    const query = `
      SELECT 
        v.Vendor_id, 
        v.Name, 
        vp.Price, 
        vp.Manufacturer, 
        vp.Form, 
        vp.Strength,
        vp.Vendor_product_id 
      FROM vendor_products vp
      JOIN vendors v ON vp.Vendor_id = v.Vendor_id
      WHERE vp.Product_Name = ?
    `;

    const [rows] = await connection.query(query, [name]);
    return NextResponse.json(rows);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to fetch vendors" }, { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}