import { createCrudHandlers } from "../utils/handlerFactory";
import { db } from "@/lib/db";

const handlers = createCrudHandlers('product_batches', 'Batch_id');
export const { GET, POST, PUT } = handlers;

export async function DELETE(req) {
    const checkKey = (req) => req.headers.get("x-api-key") === process.env.API_KEY;
    if (!checkKey(req)) return new Response("Unauthorized", { status: 401 });
    
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return new Response(JSON.stringify({ message: "Batch_id is required" }), { status: 400 });

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        
        await connection.query(`DELETE FROM stock_ledger WHERE Batch_id = ?`, [id]);
        await connection.query(`DELETE FROM product_batches WHERE Batch_id = ?`, [id]);
        
        await connection.commit();
        return Response.json({ message: "Batch and related ledger entries deleted successfully" });
    } catch (err) {
        if (connection) await connection.rollback();
        console.error(err);
        return new Response(JSON.stringify({ message: "Failed to delete batch.", error: err.message }), { status: 500 });
    } finally {
        if (connection) connection.release();
    }
}