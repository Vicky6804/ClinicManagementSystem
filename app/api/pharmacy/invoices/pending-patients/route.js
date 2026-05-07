import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    // We fetch patients who have a prescription linked to an encounter
    // We order by Datetime DESC so the most recent patients appear first
    const query = `
      SELECT DISTINCT p.Patient_id, p.Name, p.Phn_no, pv.Datetime
      FROM patients p
      JOIN patient_visit pv ON p.Patient_id = pv.Patient_id
      JOIN prescriptions pr ON pv.Encounter_id = pr.Encounter_id
      ORDER BY pv.Datetime DESC
    `;

    const [rows] = await db.query(query);
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Error fetching pending invoice patients:", error);
    return NextResponse.json({ error: "Failed to fetch patients" }, { status: 500 });
  }
}