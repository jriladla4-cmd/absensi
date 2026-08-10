import { query, queryOne } from "@/lib/pg";
import {
  LEGACY_ROLE_SLUGS,
  PERMISSION_MODULES,
  SYSTEM_ROLE_SLUGS,
} from "@/features/settings/constants";
import { toDateKey } from "@/features/attendance/utils";

export type AppRole = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  userCount: number;
};

export type RolePermission = {
  roleId: number;
  moduleKey: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
};

export type OfficeRecord = {
  id: number;
  slug: string | null;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  radiusMeters: number;
};

export type WorkShift = {
  id: number;
  name: string;
  startTime: string;
  endTime: string;
  lateToleranceMinutes: number;
  departmentId: number | null;
  departmentName: string | null;
};

export type UserShiftAssignment = {
  id: number;
  userId: number;
  shiftId: number;
  shiftName: string;
  startTime: string;
  endTime: string;
  lateToleranceMinutes: number;
  effectiveFrom: string;
  effectiveUntil: string | null;
};

export type Holiday = {
  id: number;
  dateKey: string;
  name: string;
  holidayType: "national" | "custom";
  year: number;
};

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || `role-${Date.now()}`;
}

async function countUsersForRole(roleId: number, slug: string): Promise<number> {
  const direct = await queryOne<{ c: string }>(
    `SELECT COUNT(*)::text AS c FROM users WHERE app_role_id = $1`,
    [roleId]
  );
  let count = Number(direct?.c ?? 0);
  if (slug === "admin") {
    const legacy = await queryOne<{ c: string }>(
      `SELECT COUNT(*)::text AS c FROM users WHERE app_role_id IS NULL AND role = 'admin'`
    );
    count += Number(legacy?.c ?? 0);
  } else if (slug === "employee") {
    const legacy = await queryOne<{ c: string }>(
      `SELECT COUNT(*)::text AS c FROM users WHERE app_role_id IS NULL AND role = 'employee'`
    );
    count += Number(legacy?.c ?? 0);
  }
  return count;
}

export async function listRoles(): Promise<AppRole[]> {
  const { rows } = await query<{
    id: number;
    slug: string;
    name: string;
    description: string | null;
    is_system: boolean;
  }>(`SELECT id, slug, name, description, is_system FROM app_roles ORDER BY id`);

  return Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      isSystem: row.is_system,
      userCount: await countUsersForRole(row.id, row.slug),
    }))
  );
}

export async function createRole(name: string, description?: string): Promise<AppRole> {
  let slug = slugify(name);
  const exists = await queryOne<{ id: number }>(`SELECT id FROM app_roles WHERE slug = $1`, [slug]);
  if (exists) slug = `${slug}-${Date.now()}`;

  const row = await queryOne<{
    id: number;
    slug: string;
    name: string;
    description: string | null;
    is_system: boolean;
  }>(
    `INSERT INTO app_roles (slug, name, description, is_system) VALUES ($1, $2, $3, false)
     RETURNING id, slug, name, description, is_system`,
    [slug, name, description ?? null]
  );
  if (!row) throw new Error("Gagal membuat role");

  for (const mod of PERMISSION_MODULES) {
    await query(
      `INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_delete)
       VALUES ($1, $2, false, false, false, false)`,
      [row.id, mod.key]
    );
  }

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    isSystem: row.is_system,
    userCount: 0,
  };
}

export async function updateRole(
  id: number,
  data: { name?: string; description?: string }
): Promise<AppRole> {
  const existing = await queryOne<{ slug: string; is_system: boolean }>(
    `SELECT slug, is_system FROM app_roles WHERE id = $1`,
    [id]
  );
  if (!existing) throw new Error("Role tidak ditemukan");
  if (existing.is_system && existing.slug === "admin" && data.name) {
    throw new Error("Role Admin tidak dapat diubah namanya");
  }

  const row = await queryOne<{
    id: number;
    slug: string;
    name: string;
    description: string | null;
    is_system: boolean;
  }>(
    `UPDATE app_roles SET
      name = COALESCE($2, name),
      description = COALESCE($3, description)
     WHERE id = $1
     RETURNING id, slug, name, description, is_system`,
    [id, data.name ?? null, data.description ?? null]
  );
  if (!row) throw new Error("Role tidak ditemukan");

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    isSystem: row.is_system,
    userCount: await countUsersForRole(row.id, row.slug),
  };
}

export async function deleteRole(id: number): Promise<void> {
  const row = await queryOne<{ is_system: boolean }>(
    `SELECT is_system FROM app_roles WHERE id = $1`,
    [id]
  );
  if (!row) throw new Error("Role tidak ditemukan");
  if (row.is_system) throw new Error("Role sistem tidak dapat dihapus");

  const used = await queryOne<{ c: string }>(
    `SELECT COUNT(*)::text AS c FROM users WHERE app_role_id = $1`,
    [id]
  );
  if (Number(used?.c ?? 0) > 0) throw new Error("Role masih digunakan oleh karyawan");

  await query(`DELETE FROM app_roles WHERE id = $1`, [id]);
}

export async function listPermissions(): Promise<RolePermission[]> {
  const { rows } = await query<{
    role_id: number;
    module_key: string;
    can_view: boolean;
    can_create: boolean;
    can_edit: boolean;
    can_delete: boolean;
  }>(
    `SELECT role_id, module_key, can_view, can_create, can_edit, can_delete
     FROM role_permissions ORDER BY role_id, module_key`
  );

  return rows.map((r) => ({
    roleId: r.role_id,
    moduleKey: r.module_key,
    canView: r.can_view,
    canCreate: r.can_create,
    canEdit: r.can_edit,
    canDelete: r.can_delete,
  }));
}

export async function updatePermission(
  roleId: number,
  moduleKey: string,
  patch: Partial<Pick<RolePermission, "canView" | "canCreate" | "canEdit" | "canDelete">>
): Promise<void> {
  const role = await queryOne<{ slug: string; is_system: boolean }>(
    `SELECT slug, is_system FROM app_roles WHERE id = $1`,
    [roleId]
  );
  if (!role) throw new Error("Role tidak ditemukan");
  if (role.is_system && role.slug === "admin") {
    throw new Error("Permission Admin tidak dapat diubah");
  }

  await query(
    `INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_delete)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (role_id, module_key) DO UPDATE SET
       can_view = COALESCE($3, role_permissions.can_view),
       can_create = COALESCE($4, role_permissions.can_create),
       can_edit = COALESCE($5, role_permissions.can_edit),
       can_delete = COALESCE($6, role_permissions.can_delete)`,
    [
      roleId,
      moduleKey,
      patch.canView ?? false,
      patch.canCreate ?? false,
      patch.canEdit ?? false,
      patch.canDelete ?? false,
    ]
  );
}

export async function listOffices(): Promise<OfficeRecord[]> {
  const { rows } = await query<{
    id: number;
    slug: string | null;
    name: string;
    address: string | null;
    latitude: number;
    longitude: number;
    radius_meters: number;
  }>(
    `SELECT id, slug, name, address, latitude, longitude, radius_meters
     FROM office_settings ORDER BY id`
  );

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    address: r.address,
    latitude: r.latitude,
    longitude: r.longitude,
    radiusMeters: r.radius_meters,
  }));
}

export async function createOffice(data: {
  name: string;
  address?: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}): Promise<OfficeRecord> {
  const slug = slugify(data.name);
  const row = await queryOne<{
    id: number;
    slug: string | null;
    name: string;
    address: string | null;
    latitude: number;
    longitude: number;
    radius_meters: number;
  }>(
    `INSERT INTO office_settings (slug, name, address, latitude, longitude, radius_meters)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, slug, name, address, latitude, longitude, radius_meters`,
    [slug, data.name, data.address ?? null, data.latitude, data.longitude, data.radiusMeters]
  );
  if (!row) throw new Error("Gagal menambah lokasi");
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    radiusMeters: row.radius_meters,
  };
}

export async function updateOffice(
  id: number,
  data: Partial<{
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    radiusMeters: number;
  }>
): Promise<OfficeRecord> {
  const row = await queryOne<{
    id: number;
    slug: string | null;
    name: string;
    address: string | null;
    latitude: number;
    longitude: number;
    radius_meters: number;
  }>(
    `UPDATE office_settings SET
      name = COALESCE($2, name),
      address = COALESCE($3, address),
      latitude = COALESCE($4, latitude),
      longitude = COALESCE($5, longitude),
      radius_meters = COALESCE($6, radius_meters)
     WHERE id = $1
     RETURNING id, slug, name, address, latitude, longitude, radius_meters`,
    [
      id,
      data.name ?? null,
      data.address ?? null,
      data.latitude ?? null,
      data.longitude ?? null,
      data.radiusMeters ?? null,
    ]
  );
  if (!row) throw new Error("Lokasi tidak ditemukan");
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    radiusMeters: row.radius_meters,
  };
}

export async function deleteOffice(id: number): Promise<void> {
  const count = await queryOne<{ c: string }>(`SELECT COUNT(*)::text AS c FROM office_settings`);
  if (Number(count?.c ?? 0) <= 1) throw new Error("Minimal harus ada satu lokasi kantor");
  await query(`DELETE FROM office_settings WHERE id = $1`, [id]);
}

export async function listWorkShifts(): Promise<WorkShift[]> {
  const { rows } = await query<{
    id: number;
    name: string;
    start_time: string;
    end_time: string;
    late_tolerance_minutes: number;
    department_id: number | null;
    department_name: string | null;
  }>(
    `SELECT ws.id, ws.name, ws.start_time, ws.end_time, ws.late_tolerance_minutes,
            ws.department_id, d.name AS department_name
     FROM work_shifts ws
     LEFT JOIN departments d ON d.id = ws.department_id
     ORDER BY ws.id`
  );

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    startTime: r.start_time,
    endTime: r.end_time,
    lateToleranceMinutes: r.late_tolerance_minutes,
    departmentId: r.department_id,
    departmentName: r.department_name,
  }));
}

export async function createWorkShift(data: {
  name: string;
  startTime: string;
  endTime: string;
  lateToleranceMinutes: number;
  departmentId?: number | null;
}): Promise<WorkShift> {
  const row = await queryOne<{
    id: number;
    name: string;
    start_time: string;
    end_time: string;
    late_tolerance_minutes: number;
    department_id: number | null;
  }>(
    `INSERT INTO work_shifts (name, start_time, end_time, late_tolerance_minutes, department_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, start_time, end_time, late_tolerance_minutes, department_id`,
    [data.name, data.startTime, data.endTime, data.lateToleranceMinutes, data.departmentId ?? null]
  );
  if (!row) throw new Error("Gagal menambah shift");

  let departmentName: string | null = null;
  if (row.department_id) {
    const dept = await queryOne<{ name: string }>(`SELECT name FROM departments WHERE id = $1`, [
      row.department_id,
    ]);
    departmentName = dept?.name ?? null;
  }

  return {
    id: row.id,
    name: row.name,
    startTime: row.start_time,
    endTime: row.end_time,
    lateToleranceMinutes: row.late_tolerance_minutes,
    departmentId: row.department_id,
    departmentName,
  };
}

export async function updateWorkShift(
  id: number,
  data: Partial<{
    name: string;
    startTime: string;
    endTime: string;
    lateToleranceMinutes: number;
    departmentId: number | null;
  }>
): Promise<WorkShift> {
  const existing = await queryOne<{
    name: string;
    start_time: string;
    end_time: string;
    late_tolerance_minutes: number;
    department_id: number | null;
  }>(`SELECT name, start_time, end_time, late_tolerance_minutes, department_id FROM work_shifts WHERE id = $1`, [id]);
  if (!existing) throw new Error("Shift tidak ditemukan");

  const row = await queryOne<{
    id: number;
    name: string;
    start_time: string;
    end_time: string;
    late_tolerance_minutes: number;
    department_id: number | null;
  }>(
    `UPDATE work_shifts SET
      name = $2,
      start_time = $3,
      end_time = $4,
      late_tolerance_minutes = $5,
      department_id = $6
     WHERE id = $1
     RETURNING id, name, start_time, end_time, late_tolerance_minutes, department_id`,
    [
      id,
      data.name ?? existing.name,
      data.startTime ?? existing.start_time,
      data.endTime ?? existing.end_time,
      data.lateToleranceMinutes ?? existing.late_tolerance_minutes,
      data.departmentId !== undefined ? data.departmentId : existing.department_id,
    ]
  );
  if (!row) throw new Error("Shift tidak ditemukan");

  let departmentName: string | null = null;
  if (row.department_id) {
    const dept = await queryOne<{ name: string }>(`SELECT name FROM departments WHERE id = $1`, [
      row.department_id,
    ]);
    departmentName = dept?.name ?? null;
  }

  return {
    id: row.id,
    name: row.name,
    startTime: row.start_time,
    endTime: row.end_time,
    lateToleranceMinutes: row.late_tolerance_minutes,
    departmentId: row.department_id,
    departmentName,
  };
}

export async function deleteWorkShift(id: number): Promise<void> {
  await query(`DELETE FROM work_shifts WHERE id = $1`, [id]);
}

export async function listHolidays(year?: number): Promise<Holiday[]> {
  const y = year ?? new Date().getFullYear();
  const { rows } = await query<{
    id: number;
    date_key: string;
    name: string;
    holiday_type: string;
    year: number;
  }>(
    `SELECT id, date_key, name, holiday_type, year FROM holidays WHERE year = $1 ORDER BY date_key`,
    [y]
  );

  return rows.map((r) => ({
    id: r.id,
    dateKey: r.date_key,
    name: r.name,
    holidayType: r.holiday_type as Holiday["holidayType"],
    year: r.year,
  }));
}

export async function getHolidayOnDate(dateKey: string): Promise<Holiday | null> {
  const row = await queryOne<{
    id: number;
    date_key: string;
    name: string;
    holiday_type: string;
    year: number;
  }>(
    `SELECT id, date_key, name, holiday_type, year FROM holidays WHERE date_key = $1`,
    [dateKey]
  );
  if (!row) return null;
  return {
    id: row.id,
    dateKey: row.date_key,
    name: row.name,
    holidayType: row.holiday_type as Holiday["holidayType"],
    year: row.year,
  };
}

/** Prefer user assignment, then department shift, then company-wide (null dept), then first shift. */
export async function resolveWorkShiftForUser(userId: number): Promise<WorkShift | null> {
  const todayKey = toDateKey(new Date());
  
  // Check user-specific shift assignment first
  const userShift = await queryOne<{
    id: number;
    shift_id: number;
    name: string;
    start_time: string;
    end_time: string;
    late_tolerance_minutes: number;
    department_id: number | null;
    department_name: string | null;
  }>(
    `SELECT usa.id, ws.id AS shift_id, ws.name, ws.start_time, ws.end_time, ws.late_tolerance_minutes,
            ws.department_id, d.name AS department_name
     FROM user_shift_assignments usa
     JOIN work_shifts ws ON ws.id = usa.shift_id
     LEFT JOIN departments d ON d.id = ws.department_id
     WHERE usa.user_id = $1
       AND usa.effective_from <= $2
       AND (usa.effective_until IS NULL OR usa.effective_until >= $2)
     ORDER BY usa.effective_from DESC
     LIMIT 1`,
    [userId, todayKey]
  );
  
  if (userShift) {
    return {
      id: userShift.shift_id,
      name: userShift.name,
      startTime: userShift.start_time,
      endTime: userShift.end_time,
      lateToleranceMinutes: userShift.late_tolerance_minutes,
      departmentId: userShift.department_id,
      departmentName: userShift.department_name,
    };
  }

  const user = await queryOne<{ department_id: number | null }>(
    `SELECT department_id FROM users WHERE id = $1`,
    [userId]
  );
  const departmentId = user?.department_id ?? null;

  if (departmentId != null) {
    const deptShift = await queryOne<{
      id: number;
      name: string;
      start_time: string;
      end_time: string;
      late_tolerance_minutes: number;
      department_id: number | null;
      department_name: string | null;
    }>(
      `SELECT ws.id, ws.name, ws.start_time, ws.end_time, ws.late_tolerance_minutes,
              ws.department_id, d.name AS department_name
       FROM work_shifts ws
       LEFT JOIN departments d ON d.id = ws.department_id
       WHERE ws.department_id = $1
       ORDER BY ws.id
       LIMIT 1`,
      [departmentId]
    );
    if (deptShift) {
      return {
        id: deptShift.id,
        name: deptShift.name,
        startTime: deptShift.start_time,
        endTime: deptShift.end_time,
        lateToleranceMinutes: deptShift.late_tolerance_minutes,
        departmentId: deptShift.department_id,
        departmentName: deptShift.department_name,
      };
    }
  }

  const companyShift = await queryOne<{
    id: number;
    name: string;
    start_time: string;
    end_time: string;
    late_tolerance_minutes: number;
    department_id: number | null;
    department_name: string | null;
  }>(
    `SELECT ws.id, ws.name, ws.start_time, ws.end_time, ws.late_tolerance_minutes,
            ws.department_id, d.name AS department_name
     FROM work_shifts ws
     LEFT JOIN departments d ON d.id = ws.department_id
     WHERE ws.department_id IS NULL
     ORDER BY ws.id
     LIMIT 1`
  );
  if (companyShift) {
    return {
      id: companyShift.id,
      name: companyShift.name,
      startTime: companyShift.start_time,
      endTime: companyShift.end_time,
      lateToleranceMinutes: companyShift.late_tolerance_minutes,
      departmentId: companyShift.department_id,
      departmentName: companyShift.department_name,
    };
  }

  const anyShift = await queryOne<{
    id: number;
    name: string;
    start_time: string;
    end_time: string;
    late_tolerance_minutes: number;
    department_id: number | null;
    department_name: string | null;
  }>(
    `SELECT ws.id, ws.name, ws.start_time, ws.end_time, ws.late_tolerance_minutes,
            ws.department_id, d.name AS department_name
     FROM work_shifts ws
     LEFT JOIN departments d ON d.id = ws.department_id
     ORDER BY ws.id
     LIMIT 1`
  );
  if (!anyShift) return null;
  return {
    id: anyShift.id,
    name: anyShift.name,
    startTime: anyShift.start_time,
    endTime: anyShift.end_time,
    lateToleranceMinutes: anyShift.late_tolerance_minutes,
    departmentId: anyShift.department_id,
    departmentName: anyShift.department_name,
  };
}

export async function listUserShiftAssignments(userId: number): Promise<UserShiftAssignment[]> {
  const { rows } = await query<{
    id: number;
    user_id: number;
    shift_id: number;
    shift_name: string;
    start_time: string;
    end_time: string;
    late_tolerance_minutes: number;
    effective_from: string;
    effective_until: string | null;
  }>(
    `SELECT usa.id, usa.user_id, usa.shift_id, ws.name AS shift_name, ws.start_time, ws.end_time, ws.late_tolerance_minutes,
            usa.effective_from, usa.effective_until
     FROM user_shift_assignments usa
     JOIN work_shifts ws ON ws.id = usa.shift_id
     WHERE usa.user_id = $1
     ORDER BY usa.effective_from DESC`,
    [userId]
  );

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    shiftId: r.shift_id,
    shiftName: r.shift_name,
    startTime: r.start_time,
    endTime: r.end_time,
    lateToleranceMinutes: r.late_tolerance_minutes,
    effectiveFrom: r.effective_from,
    effectiveUntil: r.effective_until,
  }));
}

export async function createUserShiftAssignment(data: {
  userId: number;
  shiftId: number;
  effectiveFrom: string;
  effectiveUntil?: string | null;
  createdBy: number;
}): Promise<UserShiftAssignment> {
  const row = await queryOne<{
    id: number;
    user_id: number;
    shift_id: number;
    effective_from: string;
    effective_until: string | null;
    shift_name: string;
    start_time: string;
    end_time: string;
    late_tolerance_minutes: number;
  }>(
    `INSERT INTO user_shift_assignments (user_id, shift_id, effective_from, effective_until, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, user_id, shift_id, effective_from, effective_until`,
    [data.userId, data.shiftId, data.effectiveFrom, data.effectiveUntil ?? null, data.createdBy]
  );
  
  const shift = await queryOne<{ name: string; start_time: string; end_time: string; late_tolerance_minutes: number }>(
    `SELECT name, start_time, end_time, late_tolerance_minutes FROM work_shifts WHERE id = $1`,
    [data.shiftId]
  );
  
  if (!row || !shift) throw new Error("Gagal membuat assign shift");
  
  return {
    id: row.id,
    userId: row.user_id,
    shiftId: row.shift_id,
    shiftName: shift.name,
    startTime: shift.start_time,
    endTime: shift.end_time,
    lateToleranceMinutes: shift.late_tolerance_minutes,
    effectiveFrom: row.effective_from,
    effectiveUntil: row.effective_until,
  };
}

export async function deleteUserShiftAssignment(id: number): Promise<void> {
  await query(`DELETE FROM user_shift_assignments WHERE id = $1`, [id]);
}

export async function createHoliday(data: {
  dateKey: string;
  name: string;
  holidayType: "national" | "custom";
}): Promise<Holiday> {
  const year = Number(data.dateKey.slice(0, 4));
  const row = await queryOne<{
    id: number;
    date_key: string;
    name: string;
    holiday_type: string;
    year: number;
  }>(
    `INSERT INTO holidays (date_key, name, holiday_type, year)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (date_key) DO UPDATE SET name = EXCLUDED.name, holiday_type = EXCLUDED.holiday_type
     RETURNING id, date_key, name, holiday_type, year`,
    [data.dateKey, data.name, data.holidayType, year]
  );
  if (!row) throw new Error("Gagal menambah hari libur");
  return {
    id: row.id,
    dateKey: row.date_key,
    name: row.name,
    holidayType: row.holiday_type as Holiday["holidayType"],
    year: row.year,
  };
}

export async function deleteHoliday(id: number): Promise<void> {
  await query(`DELETE FROM holidays WHERE id = $1`, [id]);
}

export async function importNationalHolidays(
  year: number,
  items: { dateKey: string; name: string }[]
): Promise<number> {
  let imported = 0;
  for (const item of items) {
    if (!item.dateKey.startsWith(String(year))) continue;
    const existing = await queryOne<{ id: number }>(
      `SELECT id FROM holidays WHERE date_key = $1`,
      [item.dateKey]
    );
    if (existing) continue;
    await query(
      `INSERT INTO holidays (date_key, name, holiday_type, year) VALUES ($1, $2, 'national', $3)`,
      [item.dateKey, item.name, year]
    );
    imported += 1;
  }
  return imported;
}

export async function seedDefaultRolesAndPermissions(): Promise<void> {
  await reconcileAppRolesAndPermissions();
}

/** Ensure only admin/employee system roles exist and permissions match current modules. */
export async function reconcileAppRolesAndPermissions(): Promise<void> {
  // Ensure admin + employee system roles
  const defaults = [
    {
      slug: "admin",
      name: "Admin",
      description: "Akses penuh sesuai menu admin",
      isSystem: true,
    },
    {
      slug: "employee",
      name: "Employee",
      description: "Akses karyawan standar",
      isSystem: true,
    },
  ];

  const roleIds: Record<string, number> = {};

  for (const role of defaults) {
    const existing = await queryOne<{ id: number }>(
      `SELECT id FROM app_roles WHERE slug = $1`,
      [role.slug]
    );
    if (existing) {
      roleIds[role.slug] = existing.id;
      await query(
        `UPDATE app_roles SET name = $2, description = $3, is_system = true WHERE id = $1`,
        [existing.id, role.name, role.description]
      );
      continue;
    }

    // Remap legacy names if present (e.g. hr_admin → admin)
    if (role.slug === "admin") {
      const legacyHr = await queryOne<{ id: number }>(
        `SELECT id FROM app_roles WHERE slug = 'hr_admin'`
      );
      const legacySuper = await queryOne<{ id: number }>(
        `SELECT id FROM app_roles WHERE slug = 'super_admin'`
      );
      const pick = legacyHr ?? legacySuper;
      if (pick) {
        await query(
          `UPDATE app_roles SET slug = 'admin', name = $2, description = $3, is_system = true WHERE id = $1`,
          [pick.id, role.name, role.description]
        );
        roleIds.admin = pick.id;
        continue;
      }
    }

    const row = await queryOne<{ id: number }>(
      `INSERT INTO app_roles (slug, name, description, is_system) VALUES ($1, $2, $3, $4) RETURNING id`,
      [role.slug, role.name, role.description, role.isSystem]
    );
    if (row) roleIds[role.slug] = row.id;
  }

  // Point users.role → app_role_id when missing
  const adminId = roleIds.admin;
  const employeeId = roleIds.employee;
  if (adminId) {
    await query(
      `UPDATE users SET app_role_id = $1 WHERE role = 'admin' AND (app_role_id IS NULL OR app_role_id NOT IN (SELECT id FROM app_roles WHERE slug IN ('admin','employee')))`,
      [adminId]
    );
  }
  if (employeeId) {
    await query(
      `UPDATE users SET app_role_id = $1 WHERE role = 'employee' AND (app_role_id IS NULL OR app_role_id NOT IN (SELECT id FROM app_roles WHERE slug IN ('admin','employee')))`,
      [employeeId]
    );
  }

  // Remove leftover legacy system roles (after remapping users)
  for (const slug of LEGACY_ROLE_SLUGS) {
    const legacy = await queryOne<{ id: number }>(
      `SELECT id FROM app_roles WHERE slug = $1`,
      [slug]
    );
    if (!legacy) continue;
    if (adminId) {
      await query(`UPDATE users SET app_role_id = $1 WHERE app_role_id = $2`, [
        adminId,
        legacy.id,
      ]);
    }
    await query(`DELETE FROM role_permissions WHERE role_id = $1`, [legacy.id]);
    await query(`DELETE FROM app_roles WHERE id = $1`, [legacy.id]);
  }

  const allTrue = { view: true, create: true, edit: true, delete: true };
  const empSelf = { view: true, create: true, edit: true, delete: false };
  const empView = { view: true, create: false, edit: false, delete: false };
  const none = { view: false, create: false, edit: false, delete: false };

  const matrix: Record<string, Record<string, typeof allTrue>> = {
    admin: Object.fromEntries(PERMISSION_MODULES.map((m) => [m.key, allTrue])),
    employee: {
      dashboard: empView,
      attendance: empSelf,
      request: empSelf,
      payroll: empView,
      employees: empView,
      comms: empSelf,
      settings: none,
    },
  };

  const validKeys = new Set(PERMISSION_MODULES.map((m) => m.key));

  for (const slug of SYSTEM_ROLE_SLUGS) {
    const roleId = roleIds[slug];
    if (!roleId) continue;

    // Drop obsolete module rows
    await query(
      `DELETE FROM role_permissions WHERE role_id = $1 AND module_key <> ALL($2::text[])`,
      [roleId, [...validKeys]]
    );

    for (const mod of PERMISSION_MODULES) {
      const perm = matrix[slug]?.[mod.key] ?? none;
      await query(
        `INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_delete)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (role_id, module_key) DO UPDATE SET
           can_view = EXCLUDED.can_view,
           can_create = EXCLUDED.can_create,
           can_edit = EXCLUDED.can_edit,
           can_delete = EXCLUDED.can_delete`,
        [roleId, mod.key, perm.view, perm.create, perm.edit, perm.delete]
      );
    }
  }
}


export async function seedDefaultWorkShifts(): Promise<void> {
  const count = await queryOne<{ c: string }>(`SELECT COUNT(*)::text AS c FROM work_shifts`);
  if (Number(count?.c ?? 0) > 0) return;

  await query(
    `INSERT INTO work_shifts (name, start_time, end_time, late_tolerance_minutes) VALUES
     ('Shift Reguler', '08:00', '17:00', 15),
     ('Shift Pagi', '06:00', '14:00', 10),
     ('Shift Malam', '22:00', '06:00', 15)`
  );
}
