// File: /app/api/patients/route.js

import { db } from "@/lib/db";

// GET: Fetches all patients including their profile image URL
export async function GET(req) {
    try {
        // Added Profile_image_URL to the SELECT statement
        const [rows] = await db.query(`SELECT Patient_id, Name, DOB, Gender, Phn_no, Email, Address, Profile_image_URL FROM patients`);
        return Response.json(rows);
    } catch (err) {
        console.error(`GET /patients:`, err);
        return new Response(err.message, { status: 500 });
    }
}

// POST: Creates a new patient, now accepting Profile_image_URL
// File: /app/api/patients/route.js

// POST: Creates a new patient, now expecting lowercase keys from the frontend
export async function POST(req) {
    try {
        const body = await req.json();
        // FIXED: Destructure using the lowercase keys sent by the frontend form
        const { name, dob, gender, phn_no, email, address, Profile_image_URL } = body;

        // Validation using the corrected variable names
        if (!name || !dob || !gender || !phn_no) {
            return new Response(JSON.stringify({ message: "Required fields are missing." }), { status: 400 });
        }
        
        const query = `
            INSERT INTO patients (Name, DOB, Gender, Phn_no, Email, Address, Profile_image_URL, Created_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
        `;
        
        // Pass the correct variables to the query
        const [result] = await db.query(query, [name, dob, gender, phn_no, email, address, Profile_image_URL]);
        
        return Response.json({ message: "Patient created successfully", Patient_id: result.insertId }, { status: 201 });

    } catch (err) {
        console.error('POST /patients:', err);
        return new Response(JSON.stringify({ message: "Failed to create patient", error: err.message }), { status: 500 });
    }
}

// PUT: Updates a patient, now including the ability to update the profile image URL
export async function PUT(req) {
     try {
        const body = await req.json();
        // Destructure all fields for the update
        const { Patient_id, Name, DOB, Gender, Phn_no, Email, Address, Profile_image_URL } = body;

        if (!Patient_id) {
            return new Response(JSON.stringify({ message: "Patient_id is required for an update." }), { status: 400 });
        }

        // Updated query to set the new column
        const query = `
            UPDATE patients 
            SET Name = ?, DOB = ?, Gender = ?, Phn_no = ?, Email = ?, Address = ?, Profile_image_URL = ?
            WHERE Patient_id = ?
        `;

        await db.query(query, [Name, DOB, Gender, Phn_no, Email, Address, Profile_image_URL, Patient_id]);

        return Response.json({ message: "Patient updated successfully" });
    } catch (err) {
        console.error('PUT /patients:', err);
        return new Response(JSON.stringify({ message: "Failed to update patient", error: err.message }), { status: 500 });
    }
}


// DELETE: No changes needed, as it deletes the entire row.
export async function DELETE(req) {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return new Response(JSON.stringify({ message: "Patient_id is required" }), { status: 400 });

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        await connection.query(`DELETE FROM bills WHERE Patient_id = ?`, [id]);
        await connection.query(`DELETE FROM patient_visit WHERE Patient_id = ?`, [id]);
        await connection.query(`DELETE FROM appointment WHERE Patient_id = ?`, [id]);
        await connection.query(`DELETE FROM prescriptions WHERE Patient_id = ?`, [id]);
        await connection.query(`DELETE FROM patients WHERE Patient_id = ?`, [id]);
        
        await connection.commit();
        return Response.json({ message: "Patient and all related records deleted successfully" });
    } catch (err) {
        if (connection) await connection.rollback();
        console.error(err);
        return new Response(JSON.stringify({ message: "Failed to delete patient.", error: err.message }), { status: 500 });
    } finally {
        if (connection) connection.release();
    }
}