import { db } from "@/lib/db";
import { NextResponse } from "next/server";

const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;

export async function GET(req) {
  // if (!checkKey(req)) return new NextResponse("Unauthorized", { status: 401 });

  const { searchParams } = new URL(req.url);
  const vendorId = searchParams.get("vendor_id");

  let connection;
  try {
    connection = await db.getConnection();
    let query = "SELECT * FROM vendor_products";
    let params = [];

    // Filter by Vendor ID if provided
    if (vendorId) {
      query += " WHERE Vendor_id = ?";
      params.push(vendorId);
    }
    
    query += " ORDER BY Vendor_product_id DESC";

    const [rows] = await connection.query(query, params);
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}

export async function POST(req) {
  if (!checkKey(req)) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const body = await req.json();
    const { Vendor_id, Product_Name, Form, Strength, Price, Manufacturer, Stock, Batch_Number, Description } = body;

    const connection = await db.getConnection();
    const query = `
      INSERT INTO vendor_products 
      (Vendor_id, Product_Name, Form, Strength, Price, Manufacturer, Stock, Description) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await connection.execute(query, [
      Vendor_id, Product_Name, Form, Strength, Price, Manufacturer, Stock, Description
    ]);
    connection.release();

    return NextResponse.json({ message: "Product added", id: result.insertId }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Failed to add product" }, { status: 500 });
  }
}

export async function DELETE(req) {
  if (!checkKey(req)) return new NextResponse("Unauthorized", { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  try {
    const connection = await db.getConnection();
    await connection.query("DELETE FROM vendor_products WHERE Vendor_product_id = ?", [id]);
    connection.release();
    return NextResponse.json({ message: "Deleted successfully" });
  } catch (error) {
    return NextResponse.json({ message: "Delete failed" }, { status: 500 });
  }
}