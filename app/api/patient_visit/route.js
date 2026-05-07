// Located in: app/api/patient_visit/route.js

import { createCrudHandlers } from "../utils/handlerFactory";
import { db } from "@/lib/db";

export async function GET(req) {
  let connection;
  try {
    const { searchParams } = new URL(req.url);
    const doctorId = searchParams.get("doctorId");
    const status = searchParams.get("status"); 
    const appointmentId = searchParams.get("appointmentId");

    let query = `
      SELECT 
        pv.*,
        pv.Next_visit, -- Include Next_visit column
        p.Name AS Patient_name, 
        a.Status AS Appointment_status
      FROM patient_visit pv
      JOIN patients p ON pv.Patient_id = p.Patient_id
      LEFT JOIN appointment a ON pv.Appointment_id = a.Appointment_id
    `;
    const queryParams = [];
    const conditions = [];

    if (doctorId) {
      conditions.push(`pv.Doctor_id = ?`);
      queryParams.push(doctorId);
    }

    if (status) { 
      conditions.push(`a.Status = ?`);
      queryParams.push(status);
    }

    if (appointmentId) { 
      conditions.push(`pv.Appointment_id = ?`);
      queryParams.push(appointmentId);
    }

    if (conditions.length > 0) {
      query += ` WHERE ` + conditions.join(' AND ');
    }

    connection = await db.getConnection();
    const [rows] = await connection.query(query, queryParams);
    return Response.json(rows);
  } catch (err) {
    console.error("GET /patient_visit:", err);
    return new Response(JSON.stringify({ message: "Failed to fetch patient visits", error: err.message }), { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}

export async function PUT(req) {
  let connection;
  try {
    const body = await req.json();
    // Added Next_visit to destructuring
    const { Encounter_id, Patient_id, Doctor_id, Appointment_id, Datetime, Fee, Diagnosis, Notes, Next_visit } = body;

    if (!Encounter_id) {
      return new Response(JSON.stringify({ message: "Encounter_id is required for update" }), { status: 400 });
    }

    const formattedDatetime = Datetime ? new Date(Datetime).toISOString().slice(0, 19).replace('T', ' ') : null;
    // Handle optional Next_visit
    const formattedNextVisit = Next_visit ? new Date(Next_visit).toISOString().slice(0, 10) : null;

    connection = await db.getConnection();
    await connection.beginTransaction();

    const updateQuery = `
      UPDATE patient_visit 
      SET Patient_id = ?, Doctor_id = ?, Appointment_id = ?, Datetime = ?, Fee = ?, Diagnosis = ?, Notes = ?, Next_visit = ?
      WHERE Encounter_id = ?
    `;
    await connection.query(updateQuery, [
      Patient_id, Doctor_id, Appointment_id, formattedDatetime, Fee, Diagnosis, Notes, formattedNextVisit, Encounter_id
    ]);

    await connection.commit();
    return Response.json({ message: "Patient visit updated successfully" });

  } catch (err) {
    if (connection) await connection.rollback();
    console.error("PUT /patient_visit:", err);
    return new Response(JSON.stringify({ message: "Failed to update patient visit", error: err.message }), { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}

export async function POST(req) {
  let connection;
  try {
    const body = await req.json();

    // Added Next_visit to destructuring
    let { Patient_id, Doctor_id, Appointment_id, Datetime, Fee, Diagnosis, Notes, Next_visit } = body;

    if (Appointment_id) {
      connection = await db.getConnection(); 
      const [appointmentRows] = await connection.query(
        `SELECT Doctor_id FROM appointment WHERE Appointment_id = ?`,
        [Appointment_id]
      );
      if (appointmentRows.length > 0) {
        Doctor_id = appointmentRows[0].Doctor_id;
      }
    }

    const formattedDatetime = Datetime ? new Date(Datetime).toISOString().slice(0, 19).replace('T', ' ') : null;
    const formattedNextVisit = Next_visit ? new Date(Next_visit).toISOString().slice(0, 10) : null;

    if (!connection) connection = await db.getConnection();
    await connection.beginTransaction();

    const patientVisitQuery = `
      INSERT INTO patient_visit (Patient_id, Doctor_id, Appointment_id, Datetime, Fee, Diagnosis, Notes, Next_visit) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const [visitResult] = await connection.query(patientVisitQuery, [
      Patient_id, Doctor_id, Appointment_id, formattedDatetime, Fee, Diagnosis, Notes, formattedNextVisit
    ]);

    const newEncounterId = visitResult.insertId;

    await connection.commit();

    return Response.json({
      message: "Patient visit created successfully",
      Encounter_id: newEncounterId,
    }, { status: 201 });

  } catch (err) {
    if (connection) await connection.rollback();
    console.error("POST /patient_visit:", err);
    return new Response(JSON.stringify({ message: "Failed to create patient visit", error: err.message }), { status: 500 });

  } finally {
    if (connection) connection.release();
  }
}

export async function DELETE(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return new Response(JSON.stringify({ message: "Encounter_id is required" }), { status: 400 });

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    await connection.query(`DELETE FROM initial_vitals WHERE Encounter_id = ?`, [id]);
    await connection.query(`DELETE FROM patient_visit WHERE Encounter_id = ?`, [id]);
    
    await connection.commit();
    return Response.json({ message: "Patient visit and its vitals deleted successfully" });
  } catch (err) {
    if (connection) await connection.rollback();
    console.error(err);
    return new Response(JSON.stringify({ message: "Failed to delete patient visit", error: err.message }), { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}