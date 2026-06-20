import { auth, db } from "@/lib/firebaseAdmin";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    if (!auth || !db) {
      return NextResponse.json(
        { error: "Firebase admin credentials are not configured." },
        { status: 500 },
      );
    }

    const { email, password, role } = await req.json();

    if (!email || !password || !role) {
      return NextResponse.json(
        { error: "Email, password, and role are required" },
        { status: 400 },
      );
    }

    // Create user in Firebase Authentication
    const userRecord = await auth.createUser({
      email,
      password,
    });

    // Store user role and created_at in Firestore
    await db.collection("users").doc(userRecord.uid).set({
      email,
      role,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json(
      { message: "User created successfully", uid: userRecord.uid },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error creating user:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
