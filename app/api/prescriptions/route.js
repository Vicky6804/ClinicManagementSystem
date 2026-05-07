import { createCrudHandlers } from "../utils/handlerFactory";
import { db } from "@/lib/db";

const handlers = createCrudHandlers('prescriptions', 'Prescription_id');
export const { GET, PUT, DELETE } = handlers; 

// --- CUSTOM POST: Stores Multiple Image_URLs in one column ---
export async function POST(req) {
    let connection;
    try {
        const body = await req.json();
        // Extract Image_URLs (Array) along with other data
        const { Encounter_id, Doctor_id, Patient_id, Presc_date_time, Status, Image_URLs } = body;

        connection = await db.getConnection();
        await connection.beginTransaction();

        // 1. Process Images: Convert Array to Comma-Separated String
        let imageString = null;
        if (Image_URLs && Array.isArray(Image_URLs) && Image_URLs.length > 0) {
            // Join ["url1", "url2"] into "url1,url2"
            imageString = Image_URLs.join(','); 
        }

        // 2. Insert directly into prescriptions table
        const query = `
            INSERT INTO prescriptions (Encounter_id, Doctor_id, Patient_id, Presc_date_time, Status, Image_URL) 
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        
        const formattedDateTime = Presc_date_time ? new Date(Presc_date_time).toISOString().slice(0, 19).replace('T', ' ') : null;

        // Pass 'imageString' into the query
        const [result] = await connection.query(query, [Encounter_id, Doctor_id, Patient_id, formattedDateTime, Status, imageString]);
        const newPrescriptionId = result.insertId;

        await connection.commit();
        
        return Response.json({ message: "Prescription created successfully", id: newPrescriptionId }, { status: 201 });

    } catch (err) {
        if (connection) await connection.rollback();
        console.error('POST /prescriptions:', err);
        return new Response(JSON.stringify({ message: "Failed to create prescription", error: err.message }), { status: 500 });
    } finally {
        if (connection) connection.release();
    }
}