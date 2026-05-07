// Defensive seed script that inserts minimal sample rows for referenced tables.
// It inspects INFORMATION_SCHEMA to find required columns and foreign keys,
// creates parent rows recursively when needed, and inserts sample rows for
// Patients, Encounters, Bills, Bill_items, Payment, Stock_ledger.

require('dotenv').config({ path: '.env.local' });
const mysql = require('mysql2/promise');

const DB = process.env.DATABASE_NAME;

async function getColumns(conn, table) {
  const [cols] = await conn.query(
    `SELECT COLUMN_NAME, IS_NULLABLE, COLUMN_DEFAULT, DATA_TYPE, COLUMN_KEY, EXTRA
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
     ORDER BY ORDINAL_POSITION`,
    [DB, table]
  );
  return cols;
}

async function getForeignKeys(conn, table) {
  const [fks] = await conn.query(
    `SELECT COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
     FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND REFERENCED_TABLE_NAME IS NOT NULL`,
    [DB, table]
  );
  const map = {};
  for (const r of fks) map[r.COLUMN_NAME] = { table: r.REFERENCED_TABLE_NAME, column: r.REFERENCED_COLUMN_NAME };
  return map;
}

function sampleValueForType(dt, name) {
  dt = dt.toLowerCase();
  if (dt.includes('int') || dt === 'decimal' || dt === 'double' || dt === 'float') return 1;
  if (dt === 'date') return new Date().toISOString().slice(0,10);
  if (dt.startsWith('timestamp') || dt.startsWith('datetime')) return new Date().toISOString().slice(0,19).replace('T',' ');
  if (dt === 'time') return new Date().toISOString().slice(11,19);
  // default to short string
  return `${name}_sample`;
}

async function ensureRow(conn, table, provided = {}) {
  // Insert a minimal row and return its primary id (insertId or select)
  const cols = await getColumns(conn, table);
  const fks = await getForeignKeys(conn, table);

  const insertCols = [];
  const insertVals = [];

  for (const col of cols) {
    const { COLUMN_NAME, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_KEY, EXTRA, DATA_TYPE } = col;
    // skip auto-increment primary key
    if ((EXTRA || '').toLowerCase().includes('auto_increment')) continue;
    // if provided explicitly, use it
    if (provided[COLUMN_NAME] !== undefined) {
      insertCols.push(COLUMN_NAME);
      insertVals.push(provided[COLUMN_NAME]);
      continue;
    }

    // handle foreign key: ensure parent and set ref id
    if (fks[COLUMN_NAME]) {
      const parent = fks[COLUMN_NAME].table;
      const parentIdCol = fks[COLUMN_NAME].column;
      const pid = await ensureRow(conn, parent);
      insertCols.push(COLUMN_NAME);
      insertVals.push(pid);
      continue;
    }

    // if column is nullable or has default, skip to let DB fill it
    if (IS_NULLABLE === 'YES' || COLUMN_DEFAULT !== null) continue;

    // otherwise supply a sample value based on type
    insertCols.push(COLUMN_NAME);
    insertVals.push(sampleValueForType(DATA_TYPE, COLUMN_NAME));
  }

  const sql = `INSERT INTO \`${table}\` (${insertCols.map(c=>`\`${c}\``).join(',')}) VALUES (${insertCols.map(()=>'?').join(',')})`;
  try {
    const [res] = await conn.query(sql, insertVals);
    if (res && res.insertId) return res.insertId;
    // fallback: try to select a primary key value
    const pkCol = cols.find(c => c.COLUMN_KEY === 'PRI');
    if (pkCol) {
      // select last inserted row by matching provided values
      const where = insertCols.map((c, i)=>`\`${c}\` = ${conn.escape(insertVals[i])}`).join(' AND ');
      const [rows] = await conn.query(`SELECT \`${pkCol.COLUMN_NAME}\` as id FROM \`${table}\` WHERE ${where} ORDER BY \`${pkCol.COLUMN_NAME}\` DESC LIMIT 1`);
      if (rows && rows[0]) return rows[0].id;
    }
    return null;
  } catch (err) {
    console.error(`Failed to insert into ${table}:`, err && err.message ? err.message : err);
    throw err;
  }
}

async function run() {
  const pool = await mysql.createPool({
    host: process.env.DATABASE_HOST,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
  });

  const conn = await pool.getConnection();
  try {
    console.log('Seeding sample data (this will create minimal rows for parent tables)');

    // Create minimal parent tables if they don't exist to satisfy FK references.
    async function tableExists(t) {
      const [r] = await conn.query(`SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`, [DB, t]);
      return r[0].cnt > 0;
    }

    async function createIfMissing(table, pkName) {
      const exists = await tableExists(table);
      if (exists) return false;
      console.log(`Table ${table} missing — creating a minimal placeholder table.`);
      let sql = '';
      if (table === 'Patients') {
        sql = `CREATE TABLE \`${table}\` (Patient_id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150) DEFAULT 'sample')`;
      } else if (table === 'Encounters') {
        sql = `CREATE TABLE \`${table}\` (Encounter_id INT AUTO_INCREMENT PRIMARY KEY, Patient_id INT DEFAULT NULL)`;
      } else if (table === 'Products') {
        sql = `CREATE TABLE \`${table}\` (Product_id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150) DEFAULT 'sample')`;
      } else if (table === 'Batches') {
        sql = `CREATE TABLE \`${table}\` (Batch_id INT AUTO_INCREMENT PRIMARY KEY, Product_id INT DEFAULT NULL)`;
      } else {
        // generic placeholder: use given pkName or fallback to id
        const pk = pkName || 'id';
        sql = `CREATE TABLE \`${table}\` (${pk} INT AUTO_INCREMENT PRIMARY KEY)`;
      }
      await conn.query(sql);
      return true;
    }

    // ensure basic parents (some referenced tables might have different names in this schema)
    await createIfMissing('Patients');
    await createIfMissing('Encounters');
    await createIfMissing('Products');
    await createIfMissing('Batches');

    // If Bills references other parent tables with different names, create those too
    try {
      const billFks = await getForeignKeys(conn, 'Bills');
      for (const col in billFks) {
        const parent = billFks[col].table;
        const parentCol = billFks[col].column;
        await createIfMissing(parent, parentCol);
      }
    } catch (e) {
      // ignore if Bills doesn't exist or cannot be inspected
    }

    const pid = await ensureRow(conn, 'Patients');
    console.log('Ensured Patients -> id =', pid);

    const eid = await ensureRow(conn, 'Encounters');
    console.log('Ensured Encounters -> id =', eid);

  // create a Bill; let ensureRow create any required parent rows based on actual FK mappings
  const billId = await ensureRow(conn, 'Bills');
    console.log('Created sample Bill -> id =', billId);

    // bill_items referencing bill
  const biId = await ensureRow(conn, 'Bill_items', { Bill_id: billId });
    console.log('Created sample Bill_item -> id =', biId);

    // payment referencing bill
    const payId = await ensureRow(conn, 'Payment', { Bill_id: billId });
    console.log('Created sample Payment -> id =', payId);

    // stock_ledger (may reference product/batch) - create minimal
    const slId = await ensureRow(conn, 'Stock_ledger');
    console.log('Created sample Stock_ledger -> id =', slId);

    console.log('Seeding completed.');
  } catch (err) {
    console.error('Seeding failed:', err && err.message ? err.message : err);
  } finally {
    conn.release();
    await pool.end();
  }
}

run();
