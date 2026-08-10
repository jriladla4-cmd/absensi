import { readFileSync } from "fs";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

function loadEnvLocal() {
  const raw = readFileSync(".env.local", "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvLocal();

const ACCOUNTS = [
  {
    email: "admin@payrollin.id",
    password: "admin123",
    employeeId: "ADM-001",
    fullname: "Admin HR System",
    role: "admin",
  },
  {
    email: "user@payrollin.id",
    password: "user123",
    employeeId: "USR-001",
    fullname: "User Demo",
    role: "employee",
  },
];

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL missing");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 30000,
  keepAlive: true,
  max: 1,
});

try {
  for (const account of ACCOUNTS) {
    const hash = await bcrypt.hash(account.password, 10);
    const updated = await pool.query(
      `UPDATE users SET
         password = $1,
         role = $2,
         status = 'active',
         updated_at = NOW()
       WHERE email = $3
       RETURNING id, email, role, status`,
      [hash, account.role, account.email]
    );

    if (updated.rowCount === 0) {
      const inserted = await pool.query(
        `INSERT INTO users (employee_id, fullname, email, password, role, status, join_date)
         VALUES ($1, $2, $3, $4, $5, 'active', '2025-03-15')
         RETURNING id, email, role, status`,
        [account.employeeId, account.fullname, account.email, hash, account.role]
      );
      console.log("INSERTED", inserted.rows[0]);
    } else {
      console.log("UPDATED", updated.rows[0]);
    }
  }

  console.log("credentials", ACCOUNTS.map((a) => ({ email: a.email, password: a.password })));
} catch (err) {
  console.error("ERR", err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
