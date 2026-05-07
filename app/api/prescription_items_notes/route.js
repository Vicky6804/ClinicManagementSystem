import { createCrudHandlers } from "../utils/handlerFactory";
import { db } from "@/lib/db"; // Import the database connection

const handlers = createCrudHandlers('prescription_items_notes', 'notes_id');
export const { POST, PUT, DELETE } = handlers; // Remove GET from generic handlers

export async function GET(req) {
  let connection;
  try {
    const { searchParams } = new URL(req.url);
    const searchTerm = searchParams.get("search");
    const notesId = searchParams.get("notes_id"); // Allow fetching by specific ID

    let query = `SELECT * FROM prescription_items_notes`;
    const queryParams = [];
    const conditions = [];

    if (searchTerm) {
      conditions.push(`description LIKE ?`);
      queryParams.push(`%${searchTerm}%`);
    }

    if (notesId) {
      conditions.push(`notes_id = ?`);
      queryParams.push(notesId);
    }

    if (conditions.length > 0) {
      query += ` WHERE ` + conditions.join(' AND ');
    }

    connection = await db.getConnection();
    const [rows] = await connection.query(query, queryParams);
    return Response.json(rows);
  } catch (err) {
    console.error("GET /prescription_items_notes:", err);
    return new Response(JSON.stringify({ message: "Failed to fetch prescription item notes", error: err.message }), { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}
