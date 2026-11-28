const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const isSupabaseHost = (host) => host.endsWith('.supabase.co') || host.endsWith('.pooler.supabase.com');
const sslForHost = (host) => isSupabaseHost(host)
  ? { ca: fs.readFileSync(path.join(__dirname, '..', 'certs', 'supabase-prod-ca-2021.crt'), 'utf8') }
  : true;

const pool = new Pool(connectionString
  ? {
      connectionString,
      ssl: sslForHost(new URL(connectionString).hostname),
      max: 1
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || 'badminton_db',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'yourpassword',
      ssl: process.env.DB_SSL === 'true' ? sslForHost(process.env.DB_HOST || '') : undefined
    });

pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected database error:', err);
  process.exit(-1);
});

module.exports = pool;
