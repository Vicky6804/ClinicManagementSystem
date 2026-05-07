import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const connection = await db.getConnection();
    // distinct: ensures if 2 vendors sell 'dolo', it only shows once in the list
    const [rows] = await connection.query("SELECT DISTINCT Product_Name FROM vendor_products ORDER BY Product_Name ASC");
    connection.release();
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}