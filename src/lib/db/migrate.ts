import bcrypt from "bcryptjs";
import { query, queryOne } from "@/lib/pg";
import { getOfficesFromEnv } from "@/lib/office-config";
import { syncAllActiveUsersToCompanyRoom } from "@/lib/db/chat-db";
import {
  seedDefaultRolesAndPermissions,
  seedDefaultWorkShifts,
} from "@/lib/db/settings-db";

let migrated = false;

export async function ensureDatabase() {
  if (!migrated) {
    await runMigrations();
    await seedIfEmpty();
    migrated = true;
  }
  await syncOfficeSettings();
  await ensureChatSchema();
  await ensureEmployeeHrSchema();
  await ensureSettingsSchema();
  await ensureReimbursementSchema();
  await syncAllActiveUsersToCompanyRoom();
}

async function ensureReimbursementSchema() {
  await query(`ALTER TABLE reimbursement ADD COLUMN IF NOT EXISTS expense_date TEXT`);
  await query(
    `ALTER TABLE reimbursement ADD COLUMN IF NOT EXISTS advance DOUBLE PRECISION NOT NULL DEFAULT 0`
  );
  await query(
    `ALTER TABLE reimbursement ADD COLUMN IF NOT EXISTS items JSONB NOT NULL DEFAULT '[]'::jsonb`
  );
  await query(`ALTER TABLE reimbursement ADD COLUMN IF NOT EXISTS receipt_name TEXT`);

  await query(`
    DO $$ BEGIN
      ALTER TABLE reimbursement DROP CONSTRAINT IF EXISTS reimbursement_status_check;
      ALTER TABLE reimbursement
        ADD CONSTRAINT reimbursement_status_check
        CHECK (status IN ('draft', 'pending', 'approved', 'rejected'));
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS reimbursement_audit (
      id SERIAL PRIMARY KEY,
      reimbursement_id INTEGER NOT NULL REFERENCES reimbursement(id) ON DELETE CASCADE,
      actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      actor_name TEXT,
      actor_role TEXT,
      action TEXT NOT NULL,
      from_status TEXT,
      to_status TEXT,
      note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await query(
    `CREATE INDEX IF NOT EXISTS idx_reimbursement_audit_reim
     ON reimbursement_audit(reimbursement_id, created_at ASC)`
  );

  await query(`
    UPDATE reimbursement
    SET items = jsonb_build_array(jsonb_build_object('desc', title, 'amount', amount))
    WHERE items = '[]'::jsonb AND amount > 0
  `);

  await query(`
    UPDATE reimbursement
    SET expense_date = TO_CHAR(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')
    WHERE expense_date IS NULL
  `);
}

async function ensureEmployeeHrSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS employee_contracts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      contract_type TEXT NOT NULL DEFAULT 'pkwt',
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      file_name TEXT,
      file_data TEXT,
      mime_type TEXT DEFAULT 'application/pdf',
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS employee_documents (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      doc_type TEXT NOT NULL CHECK (doc_type IN ('ktp', 'ijazah', 'npwp', 'other')),
      file_name TEXT NOT NULL,
      file_data TEXT NOT NULL,
      mime_type TEXT NOT NULL DEFAULT 'application/pdf',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
      notes TEXT,
      verified_by INTEGER REFERENCES users(id),
      verified_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_employee_contracts_user ON employee_contracts(user_id);
    CREATE INDEX IF NOT EXISTS idx_employee_documents_user ON employee_documents(user_id);

    CREATE TABLE IF NOT EXISTS divisions (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS employee_status_history (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      old_status TEXT,
      new_status TEXT NOT NULL,
      note TEXT,
      changed_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_status_history_user ON employee_status_history(user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS user_shift_assignments (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      shift_id INTEGER NOT NULL REFERENCES work_shifts(id) ON DELETE CASCADE,
      effective_from TEXT NOT NULL,
      effective_until TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(user_id, effective_from)
    );

    CREATE INDEX IF NOT EXISTS idx_user_shift_assignments_user ON user_shift_assignments(user_id, effective_from DESC);

    CREATE TABLE IF NOT EXISTS attendance_corrections (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      attendance_id INTEGER REFERENCES attendance(id) ON DELETE SET NULL,
      date_key TEXT NOT NULL,
      correction_type TEXT NOT NULL CHECK (correction_type IN ('check_in', 'check_out', 'both', 'status', 'location')),
      requested_check_in TEXT,
      requested_check_out TEXT,
      requested_status TEXT CHECK (requested_status IN ('hadir', 'telat', 'izin', 'cuti', 'sakit', 'absent', 'wfh', 'pulang_cepat')),
      requested_location TEXT,
      requested_latitude DOUBLE PRECISION,
      requested_longitude DOUBLE PRECISION,
      reason TEXT NOT NULL,
      attachment TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      reviewed_by INTEGER REFERENCES users(id),
      review_note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_attendance_corrections_user ON attendance_corrections(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_attendance_corrections_status ON attendance_corrections(status);

    CREATE TABLE IF NOT EXISTS attendance_audit_log (
      id SERIAL PRIMARY KEY,
      attendance_id INTEGER NOT NULL REFERENCES attendance(id) ON DELETE CASCADE,
      changed_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      field_name TEXT NOT NULL,
      old_value JSONB,
      new_value JSONB,
      changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_attendance_audit_log_attendance ON attendance_audit_log(attendance_id, changed_at DESC);
  `);
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS employment_status TEXT NOT NULL DEFAULT 'active'`);
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS division_id INTEGER REFERENCES divisions(id) ON DELETE SET NULL`);
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS nik TEXT`);
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT`);
  await query(`ALTER TABLE departments ADD COLUMN IF NOT EXISTS description TEXT`);
}

async function ensureSettingsSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS app_roles (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT,
      is_system BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS role_permissions (
      id SERIAL PRIMARY KEY,
      role_id INTEGER NOT NULL REFERENCES app_roles(id) ON DELETE CASCADE,
      module_key TEXT NOT NULL,
      can_view BOOLEAN NOT NULL DEFAULT false,
      can_create BOOLEAN NOT NULL DEFAULT false,
      can_edit BOOLEAN NOT NULL DEFAULT false,
      can_delete BOOLEAN NOT NULL DEFAULT false,
      UNIQUE(role_id, module_key)
    );

    CREATE TABLE IF NOT EXISTS work_shifts (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      late_tolerance_minutes INTEGER NOT NULL DEFAULT 15,
      department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS holidays (
      id SERIAL PRIMARY KEY,
      date_key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      holiday_type TEXT NOT NULL DEFAULT 'national' CHECK (holiday_type IN ('national', 'custom')),
      year INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS app_role_id INTEGER REFERENCES app_roles(id) ON DELETE SET NULL`);
  await seedDefaultRolesAndPermissions();
  await seedDefaultWorkShifts();
}

async function ensureChatSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS chat_rooms (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'company',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS chat_room_members (
      room_id INTEGER NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_read_at TIMESTAMPTZ,
      PRIMARY KEY (room_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id SERIAL PRIMARY KEY,
      room_id INTEGER NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_chat_messages_room_created ON chat_messages(room_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_chat_room_members_user ON chat_room_members(user_id);
  `);
}

async function syncOfficeSettings() {
  const offices = getOfficesFromEnv();

  const legacy = await queryOne<{ id: number }>(
    `SELECT id FROM office_settings WHERE slug IS NULL ORDER BY id LIMIT 1`
  );
  if (legacy) {
    await query(`UPDATE office_settings SET slug = $1 WHERE id = $2`, [
      offices[0].slug,
      legacy.id,
    ]);
  }

  for (const office of offices) {
    const existing = await queryOne<{ id: number }>(
      `SELECT id FROM office_settings WHERE slug = $1`,
      [office.slug]
    );
    if (existing) {
      await query(
        `UPDATE office_settings SET name = $1, latitude = $2, longitude = $3, radius_meters = $4, address = $5 WHERE id = $6`,
        [
          office.name,
          office.latitude,
          office.longitude,
          office.radiusMeters,
          office.address,
          existing.id,
        ]
      );
    } else {
      await query(
        `INSERT INTO office_settings (slug, name, latitude, longitude, radius_meters, address) VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          office.slug,
          office.name,
          office.latitude,
          office.longitude,
          office.radiusMeters,
          office.address,
        ]
      );
    }
  }
}

async function runMigrations() {
  await query(`
    CREATE TABLE IF NOT EXISTS departments (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS positions (
      id SERIAL PRIMARY KEY,
      department_id INTEGER REFERENCES departments(id),
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      employee_id TEXT NOT NULL UNIQUE,
      fullname TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      phone TEXT,
      department_id INTEGER REFERENCES departments(id),
      position_id INTEGER REFERENCES positions(id),
      role TEXT NOT NULL DEFAULT 'employee' CHECK (role IN ('admin', 'employee')),
      profile_photo TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
      join_date TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS office_settings (
      id SERIAL PRIMARY KEY,
      slug TEXT,
      name TEXT NOT NULL,
      latitude DOUBLE PRECISION NOT NULL,
      longitude DOUBLE PRECISION NOT NULL,
      radius_meters DOUBLE PRECISION NOT NULL DEFAULT 100,
      address TEXT
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date_key TEXT NOT NULL,
      date_label TEXT NOT NULL,
      check_in TEXT,
      check_out TEXT,
      check_in_photo TEXT,
      check_out_photo TEXT,
      location TEXT,
      latitude DOUBLE PRECISION,
      longitude DOUBLE PRECISION,
      accuracy DOUBLE PRECISION,
      status TEXT NOT NULL,
      working_hours DOUBLE PRECISION,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(user_id, date_key)
    );

    CREATE TABLE IF NOT EXISTS leave_requests (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      leave_type TEXT NOT NULL,
      reason TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      attachment TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      approved_by INTEGER REFERENCES users(id),
      decision_note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS reimbursement (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      amount DOUBLE PRECISION NOT NULL,
      advance DOUBLE PRECISION NOT NULL DEFAULT 0,
      expense_date TEXT,
      items JSONB NOT NULL DEFAULT '[]'::jsonb,
      receipt TEXT,
      receipt_name TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('draft', 'pending', 'approved', 'rejected')),
      approved_by INTEGER REFERENCES users(id),
      decision_note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'system',
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON attendance(user_id, date_key DESC);
    CREATE INDEX IF NOT EXISTS idx_leave_user ON leave_requests(user_id);
    CREATE INDEX IF NOT EXISTS idx_reimbursement_user ON reimbursement(user_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);

    CREATE TABLE IF NOT EXISTS overtime_requests (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date_key TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      duration_hours DOUBLE PRECISION NOT NULL DEFAULT 0,
      reason TEXT NOT NULL,
      attachment TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      approved_by INTEGER REFERENCES users(id),
      decision_note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_overtime_user ON overtime_requests(user_id);
    CREATE INDEX IF NOT EXISTS idx_overtime_status ON overtime_requests(status);

    CREATE TABLE IF NOT EXISTS announcements (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'important', 'urgent')),
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
      created_by INTEGER NOT NULL REFERENCES users(id),
      published_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_announcements_status ON announcements(status);

    CREATE TABLE IF NOT EXISTS chat_rooms (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'company',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS chat_room_members (
      room_id INTEGER NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_read_at TIMESTAMPTZ,
      PRIMARY KEY (room_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id SERIAL PRIMARY KEY,
      room_id INTEGER NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_chat_messages_room_created ON chat_messages(room_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_chat_room_members_user ON chat_room_members(user_id);
  `);
  await query(`ALTER TABLE office_settings ADD COLUMN IF NOT EXISTS address TEXT`);
  await query(`ALTER TABLE office_settings ADD COLUMN IF NOT EXISTS slug TEXT`);
  await query(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_office_settings_slug ON office_settings(slug) WHERE slug IS NOT NULL`
  );
}

async function ensureDemoAccount(opts: {
  email: string;
  password: string;
  employeeId: string;
  fullname: string;
  role: "admin" | "employee";
  phone: string;
}) {
  const hash = await bcrypt.hash(opts.password, 10);
  const engDept = await queryOne<{ id: number }>(
    `SELECT id FROM departments WHERE name = 'Engineering' LIMIT 1`
  );
  const staffPos = await queryOne<{ id: number }>(
    `SELECT id FROM positions WHERE name = 'Staff' LIMIT 1`
  );

  await query(
    `INSERT INTO users (employee_id, fullname, email, password, phone, department_id, position_id, role, status, join_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active', '2025-03-15')
     ON CONFLICT (email) DO UPDATE SET
       password = EXCLUDED.password,
       role = EXCLUDED.role,
       status = 'active',
       fullname = COALESCE(NULLIF(users.fullname, ''), EXCLUDED.fullname),
       updated_at = NOW()`,
    [
      opts.employeeId,
      opts.fullname,
      opts.email,
      hash,
      opts.phone,
      engDept?.id ?? null,
      staffPos?.id ?? null,
      opts.role,
    ]
  );
}

async function ensureDemoAccounts() {
  await ensureDemoAccount({
    email: "admin@payrollin.id",
    password: "admin123",
    employeeId: "ADM-001",
    fullname: "Admin HR System",
    role: "admin",
    phone: "+62 812-0000-0001",
  });
  await ensureDemoAccount({
    email: "user@payrollin.id",
    password: "user123",
    employeeId: "USR-001",
    fullname: "User Demo",
    role: "employee",
    phone: "+62 812-3456-7890",
  });
}

async function seedIfEmpty() {
  const existing = await queryOne<{ id: number }>(`SELECT id FROM users LIMIT 1`);
  if (!existing) {
    const deptRows = await query<{ id: number; name: string }>(`
      INSERT INTO departments (name, description) VALUES
        ('Engineering', 'Tim pengembangan produk'),
        ('HR', 'Human Resources'),
        ('Finance', 'Keuangan'),
        ('Marketing', 'Pemasaran'),
        ('Operational', 'Operasional')
      ON CONFLICT (name) DO NOTHING
      RETURNING id, name
    `);

    const engDept =
      deptRows.rows.find((d) => d.name === "Engineering")?.id ??
      (await queryOne<{ id: number }>(`SELECT id FROM departments WHERE name = 'Engineering'`))?.id;

    if (engDept) {
      const posCount = await queryOne<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM positions`
      );
      if (Number(posCount?.count ?? 0) === 0) {
        await query(
          `INSERT INTO positions (department_id, name) VALUES ($1, 'Staff'), ($1, 'Supervisor'), ($1, 'Manager')`,
          [engDept]
        );
      }
    }

    const staffPos = await queryOne<{ id: number }>(
      `SELECT id FROM positions WHERE name = 'Staff' LIMIT 1`
    );

    const offices = getOfficesFromEnv();

    const officeExists = await queryOne(`SELECT id FROM office_settings LIMIT 1`);
    if (!officeExists) {
      for (const office of offices) {
        await query(
          `INSERT INTO office_settings (slug, name, latitude, longitude, radius_meters, address)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            office.slug,
            office.name,
            office.latitude,
            office.longitude,
            office.radiusMeters,
            office.address,
          ]
        );
      }
    }

    const adminHash = await bcrypt.hash("admin123", 10);
    const empHash = await bcrypt.hash("user123", 10);

    await query(
      `INSERT INTO users (employee_id, fullname, email, password, phone, department_id, position_id, role, status, join_date)
       VALUES
         ('ADM-001', 'Admin HR System', 'admin@payrollin.id', $1, '+62 812-0000-0001', $3, $4, 'admin', 'active', '2024-01-01'),
         ('USR-001', 'User Demo', 'user@payrollin.id', $2, '+62 812-3456-7890', $3, $4, 'employee', 'active', '2025-03-15')
       ON CONFLICT (email) DO NOTHING`,
      [adminHash, empHash, engDept ?? null, staffPos?.id ?? null]
    );
  }

  await ensureDemoAccounts();
}
