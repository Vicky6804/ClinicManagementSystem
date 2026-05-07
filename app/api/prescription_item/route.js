// File: /app/api/prescription_item/route.js

import { db } from "@/lib/db";
import { createCrudHandlers } from "../utils/handlerFactory";

const tableName = 'prescription_items';
const idField = 'Prescription_item_id';

const handlers = createCrudHandlers(tableName, idField);
export const { PUT, DELETE } = handlers;

// --- CUSTOM GET: Fetches items without the removed columns ---
export async function GET(req) {
  try {
    const query = `
      SELECT 
        pi.*, 
        pf.morning, 
        pf.morning_meal, 
        pf.afternoon, 
        pf.afternoon_meal, 
        pf.evening, 
        pf.evening_meal, 
        pf.night, 
        pf.night_meal
      FROM \`${tableName}\` pi
      LEFT JOIN prescription_frequency pf ON pi.frequency_id = pf.id
    `;

    const [rows] = await db.query(query);
    return Response.json(rows);
  } catch (err) {
    console.error(`GET /${tableName} ERROR:`, err);
    return new Response(JSON.stringify({ message: err.message }), { status: 500 });
  }
}

// --- CUSTOM POST: Creates item without Image_URL or Next_visit ---
export async function POST(req) {
    try {
        const body = await req.json();
        const { Prescription_id, Product_id, Dosage, Duration, Quantity, notes_id, frequency_id } = body;

        if (!Prescription_id || !Product_id) {
            return new Response(JSON.stringify({ message: "Prescription_id and Product_id are required." }), { status: 400 });
        }
        
        const query = `
            INSERT INTO prescription_items (Prescription_id, Product_id, Dosage, Duration, Quantity, notes_id, frequency_id) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        
        const [result] = await db.query(query, [Prescription_id, Product_id, Dosage, Duration, Quantity, notes_id, frequency_id]);
        
        return Response.json({ message: "Prescription item created successfully", id: result.insertId }, { status: 201 });

    } catch (err) {
        console.error('POST /prescription_items:', err);
        return new Response(JSON.stringify({ message: "Failed to create prescription item", error: err.message }), { status: 500 });
    }
}