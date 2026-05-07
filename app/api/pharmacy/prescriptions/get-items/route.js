import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// Helper to calculate default quantity
const calculateDefaultQty = (dosage, duration, freqId, freqObj) => {
  let d = parseInt(dosage) || 1;
  let dur = parseInt(String(duration).replace(/\D/g, '')) || 1;
  let daily = (freqObj.morning||0) + (freqObj.afternoon||0) + (freqObj.evening||0) + (freqObj.night||0);
  if(daily === 0) daily = 1;
  return d * daily * dur;
};

export async function POST(req) {
  try {
    const { patientId } = await req.json();

    // Get latest prescription
    const [presc] = await db.query(`
      SELECT Prescription_id FROM prescriptions 
      WHERE Patient_id = ? ORDER BY Presc_date_time DESC LIMIT 1
    `, [patientId]);

    if (!presc.length) return NextResponse.json([]);

    // Get Items
    const query = `
      SELECT pi.Product_id, pi.Dosage, pi.Duration, p.Name, p.Unit_price, p.Form, p.Strength,
             pf.morning, pf.afternoon, pf.evening, pf.night
      FROM prescription_items pi
      JOIN products p ON pi.Product_id = p.Product_id
      LEFT JOIN prescription_frequency pf ON pi.frequency_id = pf.id
      WHERE pi.Prescription_id = ?
    `;

    const [items] = await db.query(query, [presc[0].Prescription_id]);

    // Format for frontend
    const formatted = items.map(i => ({
      productId: i.Product_id,
      productName: i.Name,
      form: i.Form,
      strength: i.Strength,
      unitPrice: i.Unit_price,
      quantity: calculateDefaultQty(i.Dosage, i.Duration, null, i), // Default calculated qty
      totalPrice: 0 // Will be calculated on frontend
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}