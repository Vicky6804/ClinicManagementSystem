import { createCrudHandlers } from "../utils/handlerFactory";
import { db } from "@/lib/db";

const handlers = createCrudHandlers('staffs_role', 'Role_id');
export const { GET, POST, PUT } = handlers;

export async function DELETE(req) {


  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return new Response(JSON.stringify({ message: "Role_id is required" }), { status: 400 });

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    await connection.query(`DELETE FROM staffs WHERE Role_id = ?`, [id]);
    await connection.query(`DELETE FROM staffs_role WHERE Role_id = ?`, [id]);
    await connection.commit();
    return Response.json({ message: "Staff role and associated staff deleted successfully" });
  } catch (err) {
    if (connection) await connection.rollback();
    console.error(err);
    return new Response(JSON.stringify({ message: "Failed to delete role", error: err.message }), { status: 500 });
  } finally {
    if (connection) connection.release();
  }
}