import bcrypt from "bcryptjs";
import { query, queryOne } from "@/lib/pg";
import type { AuthUser } from "@/lib/auth";
import { ensureUserInCompanyRoom } from "@/lib/db/chat-db";

export type UserListRow = {
  id: number;
  employee_id: string;
  fullname: string;
  email: string;
  phone: string | null;
  nik: string | null;
  address: string | null;
  role: string;
  status: string;
  join_date: string | null;
  employment_status: string | null;
  department_id: number | null;
  position_id: number | null;
  division_id: number | null;
  department_name: string | null;
  position_name: string | null;
  division_name: string | null;
};

export function toEmployeeListItem(row: UserListRow) {
  return {
    id: row.id,
    employeeId: row.employee_id,
    fullname: row.fullname,
    email: row.email,
    phone: row.phone,
    nik: row.nik,
    address: row.address,
    role: row.role as "admin" | "employee",
    status: row.status as "active" | "inactive",
    joinDate: row.join_date,
    departmentId: row.department_id,
    positionId: row.position_id,
    divisionId: row.division_id,
    departmentName: row.department_name,
    positionName: row.position_name,
    divisionName: row.division_name,
    employmentStatus: (row.employment_status || "active") as import("@/types/user").EmploymentStatus,
  };
}

export async function listUsers() {
  const { rows } = await query<UserListRow>(
    `SELECT u.id, u.employee_id, u.fullname, u.email, u.phone, u.nik, u.address,
            u.role, u.status, u.join_date, u.employment_status,
            u.department_id, u.position_id, u.division_id,
            d.name AS department_name, p.name AS position_name, dv.name AS division_name
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     LEFT JOIN positions p ON p.id = u.position_id
     LEFT JOIN divisions dv ON dv.id = u.division_id
     ORDER BY u.fullname`
  );
  return rows;
}

export async function createUser(data: {
  employeeId: string;
  fullname: string;
  email: string;
  password: string;
  phone?: string;
  nik?: string;
  address?: string;
  departmentId?: number;
  positionId?: number;
  divisionId?: number;
  role?: "admin" | "employee";
}) {
  const hash = await bcrypt.hash(data.password, 10);
  const row = await queryOne<{ id: number }>(
    `INSERT INTO users (
       employee_id, fullname, email, password, phone, nik, address,
       department_id, position_id, division_id, role, join_date
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`,
    [
      data.employeeId,
      data.fullname,
      data.email.toLowerCase(),
      hash,
      data.phone ?? null,
      data.nik ?? null,
      data.address ?? null,
      data.departmentId ?? null,
      data.positionId ?? null,
      data.divisionId ?? null,
      data.role ?? "employee",
      new Date().toISOString().slice(0, 10),
    ]
  );
  if (row?.id) await ensureUserInCompanyRoom(row.id);
  return row;
}

export async function updateUser(
  id: number,
  data: Partial<{
    fullname: string;
    phone: string;
    nik: string;
    address: string;
    departmentId: number;
    positionId: number;
    divisionId: number | null;
    status: string;
    role: string;
    profilePhoto: string | null;
  }>
) {
  await query(
    `UPDATE users SET
      fullname = COALESCE($1, fullname),
      phone = COALESCE($2, phone),
      nik = COALESCE($3, nik),
      address = COALESCE($4, address),
      department_id = COALESCE($5, department_id),
      position_id = COALESCE($6, position_id),
      division_id = CASE WHEN $7::boolean THEN $8 ELSE division_id END,
      status = COALESCE($9, status),
      role = COALESCE($10, role),
      profile_photo = CASE WHEN $11::boolean THEN $12 ELSE profile_photo END,
      updated_at = NOW()
     WHERE id = $13`,
    [
      data.fullname ?? null,
      data.phone ?? null,
      data.nik ?? null,
      data.address ?? null,
      data.departmentId ?? null,
      data.positionId ?? null,
      data.divisionId !== undefined,
      data.divisionId ?? null,
      data.status ?? null,
      data.role ?? null,
      data.profilePhoto !== undefined,
      data.profilePhoto ?? null,
      id,
    ]
  );
}

export async function deleteUser(id: number) {
  await query(`DELETE FROM users WHERE id = $1 AND role != 'admin'`, [id]);
}

export type DirectoryEmployee = {
  fullname: string;
  employeeId: string;
  email: string;
  phone: string | null;
  department: string | null;
  position: string | null;
};

export async function listEmployeeDirectory(): Promise<DirectoryEmployee[]> {
  const { rows } = await query<{
    fullname: string;
    employee_id: string;
    email: string;
    phone: string | null;
    department_name: string | null;
    position_name: string | null;
  }>(
    `SELECT u.fullname, u.employee_id, u.email, u.phone,
            d.name AS department_name, p.name AS position_name
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     LEFT JOIN positions p ON p.id = u.position_id
     WHERE u.status = 'active'
     ORDER BY u.fullname`
  );
  return rows.map((r) => ({
    fullname: r.fullname,
    employeeId: r.employee_id,
    email: r.email,
    phone: r.phone,
    department: r.department_name,
    position: r.position_name,
  }));
}

export async function updateSelfProfile(
  userId: number,
  data: { fullname?: string; phone?: string; profilePhoto?: string | null }
) {
  await updateUser(userId, {
    fullname: data.fullname,
    phone: data.phone,
    profilePhoto: data.profilePhoto,
  });
}

export async function getAdminDashboard() {
  const [users, attendance, leaves, reim, overtime] = await Promise.all([
    queryOne<{ total: string }>(`SELECT COUNT(*)::text AS total FROM users WHERE status = 'active'`),
    query<{ status: string; count: string }>(
      `SELECT status, COUNT(*)::text AS count FROM attendance
       WHERE date_key = TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD') GROUP BY status`
    ),
    queryOne<{ pending: string }>(
      `SELECT COUNT(*)::text AS pending FROM leave_requests WHERE status = 'pending'`
    ),
    queryOne<{ pending: string }>(
      `SELECT COUNT(*)::text AS pending FROM reimbursement WHERE status = 'pending'`
    ),
    queryOne<{ pending: string }>(
      `SELECT COUNT(*)::text AS pending FROM overtime_requests WHERE status = 'pending'`
    ),
  ]);

  const todayStats = { hadir: 0, telat: 0, izin: 0, cuti: 0, sakit: 0, absent: 0, wfh: 0 };
  for (const r of attendance.rows) {
    const k = r.status as keyof typeof todayStats;
    if (k in todayStats) todayStats[k] = Number(r.count);
  }

  const weekly = await query<{ day: string; hadir: string; telat: string }>(
    `SELECT TO_CHAR(d::date, 'Dy') AS day,
            COUNT(DISTINCT a.user_id) FILTER (WHERE a.status = 'hadir')::text AS hadir,
            COUNT(DISTINCT a.user_id) FILTER (WHERE a.status = 'telat')::text AS telat
     FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, '1 day') d
     LEFT JOIN attendance a ON a.date_key = TO_CHAR(d::date, 'YYYY-MM-DD')
     GROUP BY d ORDER BY d`
  );

  const monthly = await query<{ ym: string; present: string; total_emp: string }>(
    `WITH months AS (
       SELECT date_trunc('month', CURRENT_DATE) - (n || ' months')::interval AS m
       FROM generate_series(6, 0, -1) AS n
     ),
     active AS (
       SELECT COUNT(*)::float AS total
       FROM users
       WHERE status = 'active' AND role = 'employee'
     )
     SELECT TO_CHAR(months.m, 'YYYY-MM') AS ym,
            COUNT(DISTINCT a.user_id) FILTER (
              WHERE a.status IN ('hadir', 'telat')
            )::text AS present,
            COALESCE(active.total, 0)::text AS total_emp
     FROM months
     CROSS JOIN active
     LEFT JOIN attendance a
       ON a.date_key >= TO_CHAR(months.m, 'YYYY-MM-DD')
      AND a.date_key < TO_CHAR(months.m + INTERVAL '1 month', 'YYYY-MM-DD')
     GROUP BY months.m, active.total
     ORDER BY months.m`
  );

  const monthLabels = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

  return {
    totalEmployees: Number(users?.total ?? 0),
    todayStats,
    pendingLeaves: Number(leaves?.pending ?? 0),
    pendingReimbursements: Number(reim?.pending ?? 0),
    pendingOvertime: Number(overtime?.pending ?? 0),
    weeklyChart: weekly.rows.map((r) => ({
      day: r.day,
      hadir: Number(r.hadir),
      telat: Number(r.telat),
    })),
    monthlyChart: monthly.rows.map((r) => {
      const monthIdx = Number(r.ym.slice(5, 7)) - 1;
      const totalEmp = Number(r.total_emp);
      const present = Number(r.present);
      const value =
        totalEmp > 0 ? Math.round(Math.min(100, (present / totalEmp) * 100)) : 0;
      return {
        month: monthLabels[monthIdx] ?? r.ym,
        value,
      };
    }),
  };
}

export function toPublicUser(user: AuthUser) {
  return {
    id: user.id,
    employeeId: user.employeeId,
    fullname: user.fullname,
    email: user.email,
    phone: user.phone,
    role: user.role,
    department: user.departmentName,
    position: user.positionName,
    profilePhoto: user.profilePhoto,
    joinDate: user.joinDate,
    status: user.status as "active" | "inactive",
    employmentStatus: (user.employmentStatus ?? "active") as import("@/types/user").EmploymentStatus,
  };
}
