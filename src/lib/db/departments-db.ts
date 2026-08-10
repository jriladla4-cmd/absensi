import { query, queryOne } from "@/lib/pg";

export async function listDepartmentsWithPositions() {
  const [deptRes, posRes] = await Promise.all([
    query<{ id: number; name: string; description: string | null }>(
      `SELECT id, name, description FROM departments ORDER BY name`
    ),
    query<{ id: number; department_id: number | null; name: string }>(
      `SELECT id, department_id, name FROM positions ORDER BY name`
    ),
  ]);

  return deptRes.rows.map((dept) => ({
    id: dept.id,
    name: dept.name,
    description: dept.description,
    positions: posRes.rows
      .filter((pos) => pos.department_id === dept.id)
      .map((pos) => ({ id: pos.id, name: pos.name })),
  }));
}

export async function createDepartment(name: string, description?: string) {
  const row = await queryOne<{ id: number; name: string; description: string | null }>(
    `INSERT INTO departments (name, description) VALUES ($1, $2)
     RETURNING id, name, description`,
    [name.trim(), description?.trim() ?? null]
  );
  if (!row) throw new Error("Gagal membuat departemen");
  return { ...row, positions: [] };
}

export async function updateDepartment(id: number, data: { name?: string; description?: string }) {
  await query(
    `UPDATE departments SET
      name = COALESCE($1, name),
      description = COALESCE($2, description)
     WHERE id = $3`,
    [data.name?.trim() ?? null, data.description?.trim() ?? null, id]
  );
}

export async function deleteDepartment(id: number) {
  const used = await queryOne<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM users WHERE department_id = $1`,
    [id]
  );
  if (used && Number(used.count) > 0) {
    throw new Error("Departemen masih digunakan oleh karyawan");
  }
  await query(`DELETE FROM positions WHERE department_id = $1`, [id]);
  await query(`DELETE FROM departments WHERE id = $1`, [id]);
}

export async function listAllPositions() {
  const { rows } = await query<{
    id: number;
    name: string;
    department_id: number | null;
    department_name: string | null;
  }>(
    `SELECT p.id, p.name, p.department_id, d.name AS department_name
     FROM positions p
     LEFT JOIN departments d ON d.id = p.department_id
     ORDER BY d.name NULLS LAST, p.name`
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    departmentId: r.department_id,
    departmentName: r.department_name,
  }));
}

export async function createPosition(departmentId: number, name: string) {
  const row = await queryOne<{ id: number; name: string; department_id: number }>(
    `INSERT INTO positions (department_id, name) VALUES ($1, $2)
     RETURNING id, name, department_id`,
    [departmentId, name.trim()]
  );
  if (!row) throw new Error("Gagal membuat jabatan");
  return row;
}

export async function updatePosition(id: number, data: { name?: string; departmentId?: number }) {
  await query(
    `UPDATE positions SET
      name = COALESCE($1, name),
      department_id = COALESCE($2, department_id)
     WHERE id = $3`,
    [data.name?.trim() ?? null, data.departmentId ?? null, id]
  );
}

export async function deletePosition(id: number) {
  const used = await queryOne<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM users WHERE position_id = $1`,
    [id]
  );
  if (used && Number(used.count) > 0) {
    throw new Error("Jabatan masih digunakan oleh karyawan");
  }
  await query(`DELETE FROM positions WHERE id = $1`, [id]);
}
