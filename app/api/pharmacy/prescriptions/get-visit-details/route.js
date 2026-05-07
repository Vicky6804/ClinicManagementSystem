import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { patientId } = await req.json();

    // 1. Find the latest encounter via prescription or visit history
    // We prioritize the last visit recorded
    const [visit] = await db.query(`
      SELECT Encounter_id, Diagnosis 
      FROM patient_visit 
      WHERE Patient_id = ? 
      ORDER BY Datetime DESC LIMIT 1
    `, [patientId]);

    if (!visit.length) {
      // Return basics if no visit found
      const [p] = await db.query('SELECT DOB, Gender FROM patients WHERE Patient_id = ?', [patientId]);
      return NextResponse.json({ 
        diagnosis: '', bp: '', weight: '', 
        age: calculateAge(p[0]?.DOB), sex: p[0]?.Gender || '' 
      });
    }

    const encId = visit[0].Encounter_id;
    const diagnosis = visit[0].Diagnosis;

    // 2. Fetch Vitals
    const [vitals] = await db.query(`
      SELECT BP, Weight FROM initial_vitals WHERE Encounter_id = ?
    `, [encId]);

    // 3. Fetch Patient demographics
    const [patient] = await db.query(`
        SELECT DOB, Gender FROM patients WHERE Patient_id = ?
    `, [patientId]);

    return NextResponse.json({
      diagnosis: diagnosis || '',
      bp: vitals[0]?.BP || '',
      weight: vitals[0]?.Weight ? `${vitals[0].Weight} KG` : '',
      age: calculateAge(patient[0]?.DOB),
      sex: patient[0]?.Gender || ''
    });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch visit details" }, { status: 500 });
  }
}

function calculateAge(dobString) {
  if (!dobString) return '';
  const dob = new Date(dobString);
  const diff = Date.now() - dob.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}