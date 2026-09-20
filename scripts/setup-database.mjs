import fs from 'node:fs';
import mysql from 'mysql2/promise';
import { mysqlConfig } from '../lib/mysql-config.mjs';
if(fs.existsSync('.env'))process.loadEnvFile('.env');
const db=await mysql.createConnection(mysqlConfig());
try{
  const sql=fs.readFileSync(new URL('../database/schema.sql',import.meta.url),'utf8');
  for(const statement of sql.replace(/^--.*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean))await db.query(statement);
  console.log('Database tables ready. Existing records preserved.');
}finally{await db.end();}
