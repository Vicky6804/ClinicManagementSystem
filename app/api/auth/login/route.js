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

    const { idToken } = await req.json(); // Expect idToken from client

    if (!idToken) {
      return NextResponse.json(
        { error: "ID token is required" },
        { status: 400 },
      );
    }

    // Verify the ID token on the backend using Firebase Admin SDK
    const decodedToken = await auth.verifyIdToken(idToken);
    const uid = decodedToken.uid;

    // Fetch user role from Firestore using the UID from the verified token
    const userDoc = await db.collection("users").doc(uid).get();
    if (!userDoc.exists) {
      return NextResponse.json(
        { error: "User profile not found" },
        { status: 404 },
      );
    }
    const userData = userDoc.data();
    const role = userData.role;

    return NextResponse.json(
      { message: "Login successful", role },
      { status: 200 },
    ); // Only return role
  } catch (error) {
    console.error("Error logging in user:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
