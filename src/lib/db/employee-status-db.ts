import { query, queryOne } from "@/lib/pg";

export type EmploymentStatus = "active" | "cuti" | "resign" | "phk" | "probation";

export type EmployeeStatusItem = {
  id: number;
  employeeId: string;
  fullname: string;
  email: string;
  departmentName: string | null;
  positionName: string | null;
  accountStatus: "active" | "inactive";
  employmentStatus: EmploymentStatus;
};

export type StatusHistoryItem = {
  id: number;
  userId: number;
  oldStatus: string | null;
  newStatus: string;
  note: string | null;
  changedByName: string | null;
  createdAt: string;
};

export async function listEmployeeStatuses(): Promise<EmployeeStatusItem[]> {
  const { rows } = await query<{
    id: number;
    employee_id: string;
    fullname: string;
    email: string;
    status: string;
    employment_status: string;
    department_name: string | null;
    position_name: string | null;
  }>(
    `SELECT u.id, u.employee_id, u.fullname, u.email, u.status, u.employment_status,
            d.name AS department_name, p.name AS position_name
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     LEFT JOIN positions p ON p.id = u.position_id
     WHERE u.role = 'employee'
     ORDER BY u.fullname`
  );
  return rows.map((r) => ({
    id: r.id,
    employeeId: r.employee_id,
    fullname: r.fullname,
    email: r.email,
    departmentName: r.department_name,
    positionName: r.position_name,
    accountStatus: r.status as "active" | "inactive",
    employmentStatus: (r.employment_status || "active") as EmploymentStatus,
  }));
}

export async function changeEmploymentStatus(
  userId: number,
  newStatus: EmploymentStatus,
  changedBy: number,
  note?: string
) {
  const current = await queryOne<{ employment_status: string }>(
    `SELECT employment_status FROM users WHERE id = $1`,
    [userId]
  );
  if (!current) throw new Error("Karyawan tidak ditemukan");

  const oldStatus = current.employment_status;
  const deactivate = newStatus === "resign" || newStatus === "phk";

  await query(
    `UPDATE users SET
      employment_status = $1,
      status = CASE WHEN $2 THEN 'inactive' ELSE status END,
      updated_at = NOW()
     WHERE id = $3`,
    [newStatus, deactivate, userId]
  );

  await query(
    `INSERT INTO employee_status_history (user_id, old_status, new_status, note, changed_by)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, oldStatus, newStatus, note?.trim() ?? null, changedBy]
  );
}

export async function listStatusHistory(userId?: number): Promise<StatusHistoryItem[]> {
  const { rows } = await query<{
    id: number;
    user_id: number;
    old_status: string | null;
    new_status: string;
    note: string | null;
    changed_by_name: string | null;
    created_at: string;
  }>(
    userId
      ? `SELECT h.id, h.user_id, h.old_status, h.new_status, h.note, h.created_at,
                u.fullname AS changed_by_name
         FROM employee_status_history h
         LEFT JOIN users u ON u.id = h.changed_by
         WHERE h.user_id = $1
         ORDER BY h.created_at DESC
         LIMIT 50`
      : `SELECT h.id, h.user_id, h.old_status, h.new_status, h.note, h.created_at,
                u.fullname AS changed_by_name
         FROM employee_status_history h
         LEFT JOIN users u ON u.id = h.changed_by
         ORDER BY h.created_at DESC
         LIMIT 100`,
    userId ? [userId] : []
  );
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    oldStatus: r.old_status,
    newStatus: r.new_status,
    note: r.note,
    changedByName: r.changed_by_name,
    createdAt: r.created_at,
  }));
}
