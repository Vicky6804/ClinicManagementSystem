// File: app/api/prescription_frequency/route.js

import { db } from "@/lib/db";
import { NextResponse } from 'next/server';

export async function POST(req) {
  // 1. Use the same API Key security check from your other routes
  const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;
  if (!checkKey(req)) {
    // Use NextResponse for a cleaner response
    return new NextResponse("Unauthorized", { status: 401 });
  }

  let connection;
  try {
    // 2. Get the single frequency object from the frontend request
    const body = await req.json();
    const { 
      morning, morning_meal, 
      afternoon, afternoon_meal, 
      evening, evening_meal, 
      night, night_meal 
    } = body;

    connection = await db.getConnection();

    // 3. Prepare and execute the SQL INSERT statement
    // Using placeholders `?` is crucial to prevent SQL injection
    const sql = `
      INSERT INTO prescription_frequency 
      (morning, morning_meal, afternoon, afternoon_meal, evening, evening_meal, night, night_meal) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    // The `execute` method returns an array; the first element contains query results
    const [result] = await connection.execute(sql, [
      morning, morning_meal, 
      afternoon, afternoon_meal, 
      evening, evening_meal, 
      night, night_meal
    ]);

    // 4. Get the ID of the row you just inserted
    const newId = result.insertId;

    // 5. Return the new ID in the specific format your frontend expects: { id: ... }
    return NextResponse.json({ id: newId }, { status: 201 }); // 201 means "Created"

  } catch (err) {
    console.error("API Error: Failed to create prescription frequency:", err);
    return new NextResponse(
      JSON.stringify({ message: "Failed to create frequency entry", error: err.message }), 
      { status: 500 }
    );
  } finally {
    // 6. Always release the connection back to the pool
    if (connection) connection.release();
  }
}