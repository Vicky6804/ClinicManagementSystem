import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    // Fetch Product ID, Name, Price, and Form (tablet/syrup)
    const [products] = await db.query(`
      SELECT Product_id, Name, Unit_price, Form, Strength 
      FROM products 
      ORDER BY Name ASC
    `);
    return NextResponse.json(products);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}