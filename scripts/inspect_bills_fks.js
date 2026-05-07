require('dotenv').config({path:'.env.local'});
const mysql = require('mysql2/promise');
(async()=>{
  const conn = await mysql.createConnection({
    host: process.env.DATABASE_HOST,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
  });
  const [rows] = await conn.query("SELECT COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=? AND TABLE_NAME='Bills' AND REFERENCED_TABLE_NAME IS NOT NULL", [process.env.DATABASE_NAME]);
  console.log(rows);
  await conn.end();
})();
