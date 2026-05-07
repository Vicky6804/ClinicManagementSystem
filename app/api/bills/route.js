import { createCrudHandlers } from "../utils/handlerFactory";
import { db } from "@/lib/db";

const handlers = createCrudHandlers('bills', 'Bill_id');
export const { GET, POST, PUT } = handlers;

export async function DELETE(req) {
  const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;
  if (!checkKey(req)) return new Response("Unauthorized", { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return new Response(JSON.stringify({ message: "Bill_id is required" }), { status: 400 });

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    await connection.query(`DELETE FROM bill_items WHERE Bill_id = ?`, [id]);
    await connection.query(`DELETE FROM payment WHERE Bill_id = ?`, [id]);
    await connection.query(`DELETE FROM bills WHERE Bill_id = ?`, [id]);
    
    await connection.commit();
    return Response.json({ message: "Bill and associated records deleted successfully" });
  } catch (err) {
    if (connection) await connection.rollback();
    console.error(err);
    return new Response(JSON.stringify({ message: "Failed to delete bill", error: err.message }), { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}