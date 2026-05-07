// lib/db.js
import mysql from 'mysql2/promise';



export const db = mysql.createPool({
  host: process.env.MY_APP_MYSQL_HOST,
  user: process.env.MY_APP_MYSQL_USER,
  password: process.env.MY_APP_MYSQL_PASS,
  database: process.env.MY_APP_MYSQL_DB,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Custom typeCast to convert DECIMAL to float
  typeCast: function (field, next) {
    if (field.type === 'DECIMAL' || field.type === 'NEWDECIMAL') {
      const value = field.string();
      return (value === null) ? null : parseFloat(value);
    }
    return next();
  }
});
