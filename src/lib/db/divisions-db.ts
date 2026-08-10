import { query, queryOne } from "@/lib/pg";

export type DivisionRow = {
  id: number;
  name: string;
  description: string | null;
  departmentId: number | null;
  departmentName: string | null;
  employeeCount: number;
};

export async function listDivisions(): Promise<DivisionRow[]> {
  const { rows } = await query<{
    id: number;
    name: string;
    description: string | null;
    department_id: number | null;
    department_name: string | null;
    employee_count: string;
  }>(
    `SELECT dv.id, dv.name, dv.description, dv.department_id, d.name AS department_name,
            COUNT(u.id)::text AS employee_count
     FROM divisions dv
     LEFT JOIN departments d ON d.id = dv.department_id
     LEFT JOIN users u ON u.division_id = dv.id
     GROUP BY dv.id, dv.name, dv.description, dv.department_id, d.name
     ORDER BY dv.name`
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    departmentId: r.department_id,
    departmentName: r.department_name,
    employeeCount: Number(r.employee_count),
  }));
}

export async function createDivision(data: {
  name: string;
  description?: string;
  departmentId?: number;
}) {
  const row = await queryOne<{ id: number }>(
    `INSERT INTO divisions (name, description, department_id) VALUES ($1, $2, $3) RETURNING id`,
    [data.name.trim(), data.description?.trim() ?? null, data.departmentId ?? null]
  );
  if (!row) throw new Error("Gagal membuat divisi");
  return row.id;
}

export async function updateDivision(
  id: number,
  data: { name?: string; description?: string; departmentId?: number | null }
) {
  if (data.name !== undefined) {
    await query(`UPDATE divisions SET name = $1 WHERE id = $2`, [data.name.trim(), id]);
  }
  if (data.description !== undefined) {
    await query(`UPDATE divisions SET description = $1 WHERE id = $2`, [data.description?.trim() ?? null, id]);
  }
  if (data.departmentId !== undefined) {
    await query(`UPDATE divisions SET department_id = $1 WHERE id = $2`, [data.departmentId, id]);
  }
}

export async function deleteDivision(id: number) {
  const used = await queryOne<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM users WHERE division_id = $1`,
    [id]
  );
  if (used && Number(used.count) > 0) {
    throw new Error("Divisi masih digunakan oleh karyawan");
  }
  await query(`DELETE FROM divisions WHERE id = $1`, [id]);
}
