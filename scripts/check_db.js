// Simple DB check script — uses mysql2/promise and process.env
// Run with: node scripts/check_db.js

const fs = require('fs');
// Load .env.local if present so this script can use the same env vars as Next
if (fs.existsSync('.env.local')) {
  require('dotenv').config({ path: '.env.local' });
} else {
  // fallback to default .env if present
  require('dotenv').config();
}

const mysql = require('mysql2/promise');

async function run() {
  const cfg = {
    host: process.env.DATABASE_HOST,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
    port: process.env.DATABASE_PORT ? Number(process.env.DATABASE_PORT) : undefined,
    waitForConnections: true,
    connectionLimit: 2,
    queueLimit: 0,
  };

  console.log('Using DB config (sensitive values hidden):');
  console.log({ host: cfg.host, user: cfg.user, database: cfg.database, port: cfg.port });

  if (!cfg.host || !cfg.user || !cfg.database) {
    console.error('Missing DATABASE_HOST / DATABASE_USER / DATABASE_NAME environment variables. Aborting.');
    process.exitCode = 2;
    return;
  }

  let pool;
  try {
    pool = mysql.createPool(cfg);
    const [rows] = await pool.query('SELECT 1 + 1 AS test');
    console.log('Connection test query result:', rows[0]);
  } catch (err) {
    console.error('Failed to connect to DB or run test query:');
    console.error(err && err.message ? err.message : err);
    process.exitCode = 3;
    return;
  }

  const tables = ['Bills', 'bill_items', 'payment', 'stock_ledger'];
  for (const t of tables) {
    try {
      const [r] = await pool.query(`SELECT COUNT(*) AS cnt FROM \`${t}\``);
      console.log(`Table ${t}: OK — rows =`, r[0].cnt);
    } catch (err) {
      console.error(`Table ${t}: ERROR —`, err && err.message ? err.message : err);
    }
  }

  try {
    await pool.end();
  } catch (e) {}
}

run();
