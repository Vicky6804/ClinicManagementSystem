import { createCrudHandlers } from "../utils/handlerFactory";
import { db } from "@/lib/db";

// Note: The defaultHandlers are kept for POST and PUT, but we will override GET.
const defaultHandlers = createCrudHandlers('doctors', 'Doctor_id');

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email");
  const id = searchParams.get("id");

  // --- SQL QUERY WITH JOIN ---
  // This query combines the doctors table with the staffs table to get the Name.
  // We rename s.Name to Doctor_name so the frontend receives the expected property.
  const baseQuery = `
    SELECT 
      d.Doctor_id, 
      s.Name AS Doctor_name, 
      d.Specialization, 
      d.Fee, 
      d.DOJ, 
      s.Email 
    FROM 
      doctors d 
    JOIN 
      staffs s ON d.Doctor_id = s.Staff_id
  `;

  // Scenario 1: Fetch a single doctor by email (for login)
  if (email) {
    try {
      const query = `${baseQuery} WHERE s.Email = ?`;
      const [rows] = await db.query(query, [email]);
      return Response.json(rows); // Returns an array, as before
    } catch (err) {
      console.error(`GET /doctors?email=${email}:`, err);
      return new Response(err.message, { status: 500 });
    }
  } 
  
  // Scenario 2: Fetch a single doctor by ID
  else if (id) {
    try {
      const query = `${baseQuery} WHERE d.Doctor_id = ?`;
      const [rows] = await db.query(query, [id]);
      return Response.json(rows.length > 0 ? rows[0] : null);
    } catch (err) {
      console.error(`GET /doctors?id=${id}:`, err);
      return new Response(err.message, { status: 500 });
    }
  } 
  
  // Scenario 3: Fetch ALL doctors (for the history modal)
  else {
    try {
      const [rows] = await db.query(baseQuery);
      return Response.json(rows);
    } catch (err) {
      console.error('GET /doctors (all):', err);
      return new Response(err.message, { status: 500 });
    }
  }
}

// POST and PUT can remain the same as they operate on the 'doctors' table fields
export const { POST, PUT } = defaultHandlers;

// Your DELETE function is complex and seems correct, so it remains unchanged.
export async function DELETE(req) {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return new Response(JSON.stringify({ message: "Doctor_id is required" }), { status: 400 });

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        await connection.query(`DELETE FROM patient_visit WHERE Doctor_id = ?`, [id]);
        await connection.query(`DELETE FROM appointment WHERE Doctor_id = ?`, [id]);
        await connection.query(`DELETE FROM prescriptions WHERE Doctor_id = ?`, [id]);
        
        await connection.query(`DELETE FROM doctors WHERE Doctor_id = ?`, [id]);
        
        await connection.commit();
        return Response.json({ message: "Doctor and all related direct records deleted successfully" });
    } catch (err) {
        if (connection) await connection.rollback();
        console.error(err);
        return new Response(JSON.stringify({ message: "Failed to delete doctor.", error: err.message }), { status: 500 });
    } finally {
        if (connection) connection.release();
    }
}