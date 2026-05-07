import { createCrudHandlers } from "../utils/handlerFactory";
import { db } from "@/lib/db";

// We are providing our own custom handlers for GET, POST, and DELETE.
// The PUT handler can still use the generic factory.
const handlers = createCrudHandlers('appointment', 'Appointment_id');
export const { PUT } = handlers; // Only export PUT from the generic handlers

/**
 * CUSTOM GET HANDLER
 * Fetches appointments, optionally filtered by doctorId, and includes the associated Encounter_id from patient_visit.
 */
export async function GET(req) {
    const { searchParams } = new URL(req.url);
    const doctorId = searchParams.get("doctorId");

    let connection;
    try {
        connection = await db.getConnection();
        let query = `
            SELECT 
                a.*, 
                pv.Encounter_id 
            FROM 
                appointment a
            LEFT JOIN 
                patient_visit pv ON a.Appointment_id = pv.Appointment_id
        `;
        const queryParams = [];

        if (doctorId) {
            query += ` WHERE a.Doctor_id = ?`;
            queryParams.push(doctorId);
        }

        const [rows] = await connection.query(query, queryParams);
        return new Response(JSON.stringify(rows), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (err) {
        console.error("API Error: Failed to fetch appointments:", err);
        return new Response(JSON.stringify({ message: "Failed to fetch appointments.", error: err.message }), { status: 500 });
    } finally {
        if (connection) connection.release();
    }
}

/**
 * CUSTOM POST HANDLER
 * Creates an appointment and explicitly returns the new Appointment_id in the response,
 * which is critical for the frontend to link subsequent records.
 */
export async function POST(req) {
    const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;
    // In a real application, implement more robust authentication/authorization.
    // if (!checkKey(req)) return new Response("Unauthorized", { status: 401 });

    let connection;
    try {
        const body = await req.json();
        const { Patient_id, Doctor_id, Appointment_datetime, Status, Reason } = body;

        // Validate required fields
        if (!Patient_id || !Doctor_id || !Appointment_datetime || !Reason) {
            return new Response(JSON.stringify({ message: "Missing required fields for appointment." }), { status: 400 });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const insertQuery = `
            INSERT INTO appointment (Patient_id, Doctor_id, Appointment_datetime, Status, Reason, Created_at) 
            VALUES (?, ?, ?, ?, ?, NOW())
        `;
        
        const [result] = await connection.query(insertQuery, [
            Patient_id, 
            Doctor_id, 
            Appointment_datetime, 
            Status || 'Scheduled', // Default to 'Scheduled' if not provided
            Reason
        ]);

        const newAppointmentId = result.insertId;

        await connection.commit();

        // **CRITICAL FIX**: Return the new ID in a structured JSON object
        // The key 'Appointment_id' must match what the frontend expects.
        return new Response(JSON.stringify({ 
            message: "Appointment created successfully", 
            Appointment_id: newAppointmentId 
        }), { 
            status: 201,
            headers: { 'Content-Type': 'application/json' }
        });

    } catch (err) {
        if (connection) await connection.rollback();
        console.error("API Error: Failed to create appointment:", err);
        return new Response(JSON.stringify({ message: "Failed to create appointment.", error: err.message }), { status: 500 });
    } finally {
        if (connection) connection.release();
    }
}

/**
 * CUSTOM DELETE HANDLER
 * Deletes an appointment based on its ID.
 */
export async function DELETE(req) {
    const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;
    // if (!checkKey(req)) return new Response("Unauthorized", { status: 401 });
    
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return new Response(JSON.stringify({ message: "Appointment_id is required" }), { status: 400 });

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        
        // Before deleting an appointment, you might need to handle related records
        // in `patient_visit` or `initial_vitals` if you don't have ON DELETE CASCADE.
        await connection.query(`DELETE FROM appointment WHERE Appointment_id = ?`, [id]);
        
        await connection.commit();
        return new Response(JSON.stringify({ message: "Appointment deleted successfully" }));
    } catch (err) {
        if (connection) await connection.rollback();
        console.error(err);
        return new Response(JSON.stringify({ message: "Failed to delete appointment.", error: err.message }), { status: 500 });
    } finally {
        if (connection) connection.release();
    }
}
