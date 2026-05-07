import { db } from "@/lib/db";
import { createCrudHandlers } from "../utils/handlerFactory";

const baseHandlers = createCrudHandlers('initial_vitals', 'Vitals_id');

export const GET = baseHandlers.GET;
export const PUT = baseHandlers.PUT;
export const DELETE = baseHandlers.DELETE;

export async function POST(req) {
    const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;
    if (!checkKey(req)) return new Response("Unauthorized", { status: 401 });

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

    const { Encounter_id, Patient_id, BP, Heart_rate, Temp, Weight, Height } = await req.json();
    console.log("Received initial vitals data (re-added logging):", { Encounter_id, Patient_id, BP, Heart_rate, Temp, Weight, Height });

    if (!Patient_id) { // Encounter_id can be null, as per schema trigger logic
        console.error("Missing Patient_id for initial vitals (re-added logging).");
        return new Response(JSON.stringify({ message: "Patient_id is required" }), { status: 400 });
    }

        const [result] = await connection.query(
            `INSERT INTO initial_vitals (Encounter_id, Patient_id, BP, Heart_rate, Temp, Weight, Height, Created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
            [Encounter_id, Patient_id, BP || null, Heart_rate || null, Temp || null, Weight || null, Height || null]
        );

        const vitalsId = result.insertId;

        await connection.commit();

        return Response.json({ message: "Initial vitals created successfully", Vitals_id: vitalsId, Encounter_id: Encounter_id });

    } catch (err) {
        if (connection) await connection.rollback();
        console.error(err);
        return new Response(JSON.stringify({ message: "Failed to create initial vitals.", error: err.message }), { status: 500 });
    } finally {
        if (connection) connection.release();
    }
}
