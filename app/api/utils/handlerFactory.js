import { db } from "@/lib/db";

// Helper function to format datetime strings for MySQL
const formatDatetimeForMySQL = (datetimeString) => {
  if (!datetimeString) return null;
  try {
    return new Date(datetimeString).toISOString().slice(0, 19).replace('T', ' ');
  } catch (e) {
    console.error("Error formatting datetime:", datetimeString, e);
    return null;
  }
};

// Generic Factory for basic CRUD operations
export const createCrudHandlers = (tableName, idField) => ({
  GET: async (req) => {
    try {
      const [rows] = await db.query(`SELECT * FROM ${tableName}`);
      return Response.json(rows);
    } catch (err) {
      console.error(`GET /${tableName}:`, err);
      return new Response(err.message, { status: 500 });
    }
  },

  POST: async (req) => {
    try {
      const body = await req.json();
      let dataToInsert = { ...body };

      // Format datetime fields
      for (const key in dataToInsert) {
        if (key.toLowerCase().includes('date') || key.toLowerCase().includes('time')) {
          dataToInsert[key] = formatDatetimeForMySQL(dataToInsert[key]);
        }
      }

      // Check if the idField is auto-incrementing and not provided.
      // For auto-incrementing fields, we should let the DB handle it.
      // This assumes `idField` is the primary key and auto-incrementing.
      if (idField === 'Prescription_item_id' || idField === 'Product_id' || idField === 'Appointment_id' || idField === 'Bill_id' || idField === 'Doctor_id' || idField === 'Vitals_id' || idField === 'Encounter_id' || idField === 'Patient_id' || idField === 'Payment_id' || idField === 'Prescription_id' || idField === 'Batch_id' || idField === 'Po_id' || idField === 'Po_item_id' || idField === 'Staff_id' || idField === 'Role_id' || idField === 'Ledger_id' || idField === 'Vendor_id') {
        if (!dataToInsert[idField]) {
          // If ID is not provided and it's an auto-increment field, remove it from dataToInsert
          // so the database can generate it.
          const { [idField]: _, ...rest } = dataToInsert;
          dataToInsert = rest;
        }
      } else {
        // For non-auto-incrementing ID fields, or if ID is explicitly provided,
        // ensure it's a valid integer or generate one if missing.
        if (!dataToInsert[idField] || isNaN(parseInt(dataToInsert[idField]))) {
          const [maxIdResult] = await db.query(`SELECT MAX(\`${idField}\`) as maxId FROM \`${tableName}\``);
          const maxId = maxIdResult[0].maxId || 0;
          dataToInsert[idField] = maxId + 1;
        }
      }

      const columns = Object.keys(dataToInsert).map(c => `\`${c}\``).join(", ");
      const placeholders = Object.keys(dataToInsert).map(() => "?").join(", ");
      const values = Object.values(dataToInsert);
      
      const query = `INSERT INTO \`${tableName}\` (${columns}) VALUES (${placeholders})`;
      console.log(`Executing query: ${query} with values:`, values); // Log query for debugging
      
      const [result] = await db.query(query, values);
      return Response.json({ message: `${tableName} entry added successfully`, id: result.insertId || dataToInsert[idField] });
    } catch (err) {
      console.error(`POST /${tableName}:`, err);
      return new Response(JSON.stringify({ message: `Failed to add ${tableName} entry`, error: err.message, sqlMessage: err.sqlMessage, sql: err.sql }), { status: 500 });
    }
  },

  PUT: async (req) => {
    try {
      const body = await req.json();
      const id = body[idField];
      delete body[idField];
      
      // Format datetime fields for update
      for (const key in body) {
        if (key.toLowerCase().includes('date') || key.toLowerCase().includes('time')) {
          body[key] = formatDatetimeForMySQL(body[key]);
        }
      }

      const setClause = Object.keys(body).map(key => `\`${key}\` = ?`).join(", ");
      const values = [...Object.values(body), id];
      
      await db.query(`UPDATE \`${tableName}\` SET ${setClause} WHERE \`${idField}\` = ?`, values);
      return Response.json({ message: `${tableName} entry updated successfully` });
    } catch (err) {
      console.error(`PUT /${tableName}:`, err);
      return new Response(err.message, { status: 500 });
    }
  },

  DELETE: async (req) => {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    
    if (!id) return new Response(JSON.stringify({ message: `${idField} is required` }), { status: 400 });

    try {
      await db.query(`DELETE FROM \`${tableName}\` WHERE \`${idField}\` = ?`, [id]);
      return Response.json({ message: `${tableName} entry deleted successfully` });
    } catch (err) {
      console.error(`DELETE /${tableName}:`, err);
      if (err.code === 'ER_ROW_IS_REFERENCED_2') {
        return new Response(
          JSON.stringify({ message: `Cannot delete: this entry is referenced by other records.`, error: err.sqlMessage }),
          { status: 409 } // Conflict
        );
      }
      return new Response(err.message, { status: 500 });
    }
  }
});
