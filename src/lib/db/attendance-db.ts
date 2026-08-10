import { query, queryOne } from "@/lib/pg";
import {
  findMatchingOffice,
  nearestOfficeDistance,
  detectMockGps,
  type OfficeSettings,
  type MockGpsResult,
} from "@/lib/geo-utils";
import { getOfficesFromEnv, getMaxGpsAccuracyMeters } from "@/lib/office-config";
import {
  getHolidayOnDate,
  resolveWorkShiftForUser,
  type Holiday,
  type WorkShift,
} from "@/lib/db/settings-db";
import {
  toDateKey,
  formatRecordDate,
  shortLocation,
  checkInStatus,
  calcRecordWorkSeconds,
  parseTimeToMinutes,
} from "@/features/attendance/utils";
import type { AttendanceRecord } from "@/types/attendance";

async function hasWfhLeave(userId: number, dateKey: string): Promise<boolean> {
  const leave = await queryOne<{ id: number }>(
    `SELECT id FROM leave_requests 
     WHERE user_id = $1 
       AND status = 'approved' 
       AND leave_type = 'wfh'
       AND $2 BETWEEN start_date AND end_date`,
    [userId, dateKey]
  );
  return !!leave;
}

/** Determine the correct date_key for a shift, handling overnight shifts */
function getShiftDateKey(now: Date, shift: WorkShift | null): string {
  if (!shift) return toDateKey(now);
  
  const startMins = parseTimeToMinutes(shift.startTime) ?? 0;
  const endMins = parseTimeToMinutes(shift.endTime) ?? 0;
  const nowMins = now.getHours() * 60 + now.getMinutes();
  
  // Overnight shift: end time is before start time (e.g., 23:00 - 07:00)
  const isOvernight = endMins < startMins;
  
  if (isOvernight) {
    // If current time is before shift end time (e.g., 06:00 for a 23:00-07:00 shift),
    // it belongs to the previous day's shift
    if (nowMins < endMins) {
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      return toDateKey(yesterday);
    }
    // Otherwise it's the shift start day
    return toDateKey(now);
  }
  
  return toDateKey(now);
}

export type AttendanceTodayMeta = {
  holiday: Pick<Holiday, "dateKey" | "name" | "holidayType"> | null;
  workShift: Pick<
    WorkShift,
    "id" | "name" | "startTime" | "endTime" | "lateToleranceMinutes"
  > | null;
};

async function assertNotHoliday(dateKey: string) {
  const holiday = await getHolidayOnDate(dateKey);
  if (holiday) {
    throw new Error(
      `Hari ini libur: ${holiday.name}. Absensi tidak tersedia.`
    );
  }
}

export async function getAttendanceTodayMeta(userId: number): Promise<AttendanceTodayMeta> {
  const dateKey = toDateKey(new Date());
  const [holiday, workShift] = await Promise.all([
    getHolidayOnDate(dateKey),
    resolveWorkShiftForUser(userId),
  ]);
  return {
    holiday: holiday
      ? {
          dateKey: holiday.dateKey,
          name: holiday.name,
          holidayType: holiday.holidayType,
        }
      : null,
    workShift: workShift
      ? {
          id: workShift.id,
          name: workShift.name,
          startTime: workShift.startTime,
          endTime: workShift.endTime,
          lateToleranceMinutes: workShift.lateToleranceMinutes,
        }
      : null,
  };
}

interface AttendanceRow {
  id: number;
  user_id: number;
  date_key: string;
  date_label: string;
  check_in: string | null;
  check_out: string | null;
  check_in_photo: string | null;
  check_out_photo: string | null;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  status: string;
  working_hours: number | null;
}

function mapRow(row: AttendanceRow): AttendanceRecord {
  return {
    id: row.id,
    dateKey: row.date_key,
    date: row.date_label,
    checkIn: row.check_in,
    checkOut: row.check_out,
    status: row.status as AttendanceRecord["status"],
    location: row.location,
    latitude: row.latitude,
    longitude: row.longitude,
    accuracy: row.accuracy,
    checkInPhoto: row.check_in_photo,
    checkOutPhoto: row.check_out_photo,
    workingHours: row.working_hours,
    photo: row.check_in_photo ?? row.check_out_photo,
  };
}

function calcWorkingHours(checkIn: string | null, checkOut: string | null): number | null {
  const secs = calcRecordWorkSeconds({ checkIn, checkOut });
  if (secs <= 0) return null;
  return Math.round((secs / 3600) * 100) / 100;
}

export async function listOfficeSettings(): Promise<OfficeSettings[]> {
  const { rows } = await query<{
    slug: string | null;
    name: string;
    latitude: number;
    longitude: number;
    radius_meters: number;
  }>(
    `SELECT slug, name, latitude, longitude, radius_meters FROM office_settings ORDER BY id`
  );

  if (rows.length > 0) {
    return rows.map((row) => ({
      slug: row.slug ?? undefined,
      name: row.name,
      latitude: row.latitude,
      longitude: row.longitude,
      radiusMeters: row.radius_meters,
    }));
  }

  return getOfficesFromEnv();
}

/** @deprecated gunakan listOfficeSettings */
export async function getOfficeSettings(): Promise<OfficeSettings> {
  const offices = await listOfficeSettings();
  return offices[0];
}

export async function validateAttendanceLocation(
  latitude: number,
  longitude: number,
  accuracy: number,
  skipGps = false,
  extra?: {
    altitude?: number | null;
    speed?: number | null;
    heading?: number | null;
    timestamp?: number;
    previousLocation?: { latitude: number; longitude: number; timestamp: number } | null;
  }
) {
  if (skipGps) return;
  
  const maxAccuracy = getMaxGpsAccuracyMeters();
  if (accuracy > maxAccuracy) {
    throw new Error(
      `Akurasi GPS harus ≤ ${maxAccuracy} meter (saat ini ±${Math.round(accuracy)}m). Coba dekat jendela atau area terbuka.`
    );
  }

  // Mock GPS detection
  const mockResult = detectMockGps({
    latitude,
    longitude,
    accuracy,
    altitude: extra?.altitude ?? null,
    speed: extra?.speed ?? null,
    heading: extra?.heading ?? null,
    timestamp: extra?.timestamp ?? Date.now(),
    previousLocation: extra?.previousLocation ?? null,
  });
  
  if (mockResult.isMock) {
    throw new Error(
      `Deteksi lokasi mencurigakan: ${mockResult.reasons.join("; ")} (Risk: ${mockResult.riskScore}%)`
    );
  }
  
  const offices = await listOfficeSettings();
  const matched = findMatchingOffice(latitude, longitude, offices);
  if (matched) return;

  const nearest = nearestOfficeDistance(latitude, longitude, offices);
  if (!nearest) {
    throw new Error("Lokasi kantor belum dikonfigurasi.");
  }
  const label = nearest.office.name ?? "kantor";
  throw new Error(
    `Lokasi di luar radius semua kantor (terdekat ${Math.round(nearest.distance)}m dari ${label}, maks ${nearest.office.radiusMeters}m)`
  );
}

export async function listAttendanceForUser(userId: number): Promise<AttendanceRecord[]> {
  const { rows } = await query<AttendanceRow>(
    `SELECT * FROM attendance WHERE user_id = $1 ORDER BY date_key DESC`,
    [userId]
  );
  return rows.map(mapRow);
}

export async function listAllAttendance(): Promise<
  (AttendanceRecord & { userId: number; fullname: string })[]
> {
  const { rows } = await query<AttendanceRow & { fullname: string }>(
    `SELECT a.*, u.fullname FROM attendance a
     JOIN users u ON u.id = a.user_id
     ORDER BY a.date_key DESC, a.id DESC`
  );
  return rows.map((r) => ({ ...mapRow(r), userId: r.user_id, fullname: r.fullname }));
}

export async function getTodayAttendance(userId: number): Promise<AttendanceRecord | null> {
  const todayKey = toDateKey(new Date());
  const row = await queryOne<AttendanceRow>(
    `SELECT * FROM attendance WHERE user_id = $1 AND date_key = $2`,
    [userId, todayKey]
  );
  return row ? mapRow(row) : null;
}

export async function recordCheckIn(
  userId: number,
  data: {
    photo: string;
    latitude: number;
    longitude: number;
    accuracy: number;
    address: string;
    altitude?: number;
    speed?: number;
    heading?: number;
    timestamp?: number;
  }
): Promise<AttendanceRecord> {
  const now = new Date();
  const shift = await resolveWorkShiftForUser(userId);
  const dateKey = getShiftDateKey(now, shift);
  await assertNotHoliday(dateKey);

  // Get previous check-in for mock GPS detection
  const previous = await queryOne<{ latitude: number; longitude: number; created_at: string }>(
    `SELECT latitude, longitude, created_at FROM attendance 
     WHERE user_id = $1 AND latitude IS NOT NULL AND longitude IS NOT NULL
     ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );

  const skipGps = await hasWfhLeave(userId, dateKey);
  await validateAttendanceLocation(data.latitude, data.longitude, data.accuracy, skipGps, {
    altitude: data.altitude,
    speed: data.speed,
    heading: data.heading,
    timestamp: data.timestamp,
    previousLocation: previous ? {
      latitude: previous.latitude,
      longitude: previous.longitude,
      timestamp: new Date(previous.created_at).getTime(),
    } : null,
  });

  const existing = await queryOne<AttendanceRow>(
    `SELECT * FROM attendance WHERE user_id = $1 AND date_key = $2`,
    [userId, dateKey]
  );

  if (existing?.check_in) {
    throw new Error("Anda sudah absen masuk hari ini");
  }

  const checkIn = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const location = shortLocation(data.address);
  const status = checkInStatus(now, {
    startTime: shift?.startTime,
    lateToleranceMinutes: shift?.lateToleranceMinutes,
  });

  if (existing) {
    await query(
      `UPDATE attendance SET
        check_in = $1, check_out = NULL, status = $2, location = $3,
        latitude = $4, longitude = $5, accuracy = $6, check_in_photo = $7,
        working_hours = NULL, updated_at = NOW()
       WHERE user_id = $8 AND date_key = $9`,
      [
        checkIn,
        status,
        location,
        data.latitude,
        data.longitude,
        data.accuracy,
        data.photo,
        userId,
        dateKey,
      ]
    );
  } else {
    await query(
      `INSERT INTO attendance (
        user_id, date_key, date_label, check_in, status, location,
        latitude, longitude, accuracy, check_in_photo
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        userId,
        dateKey,
        formatRecordDate(new Date(dateKey + 'T00:00:00')),
        checkIn,
        status,
        location,
        data.latitude,
        data.longitude,
        data.accuracy,
        data.photo,
      ]
    );
  }

  return (await queryOne<AttendanceRow>(
    `SELECT * FROM attendance WHERE user_id = $1 AND date_key = $2`,
    [userId, dateKey]
  ))! && mapRow((await queryOne<AttendanceRow>(
    `SELECT * FROM attendance WHERE user_id = $1 AND date_key = $2`,
    [userId, dateKey]
  ))!);
}

export async function recordCheckOut(
  userId: number,
  data: {
    photo: string;
    latitude: number;
    longitude: number;
    accuracy: number;
    address: string;
    autoOvertime?: boolean;
    altitude?: number;
    speed?: number;
    heading?: number;
    timestamp?: number;
  }
): Promise<AttendanceRecord> {
  const now = new Date();
  const shift = await resolveWorkShiftForUser(userId);
  const dateKey = getShiftDateKey(now, shift);
  await assertNotHoliday(dateKey);

  // Get previous check-in for mock GPS detection
  const previous = await queryOne<{ latitude: number; longitude: number; created_at: string }>(
    `SELECT latitude, longitude, created_at FROM attendance 
     WHERE user_id = $1 AND latitude IS NOT NULL AND longitude IS NOT NULL
     ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );

  const skipGps = await hasWfhLeave(userId, dateKey);
  await validateAttendanceLocation(data.latitude, data.longitude, data.accuracy, skipGps, {
    altitude: data.altitude,
    speed: data.speed,
    heading: data.heading,
    timestamp: data.timestamp,
    previousLocation: previous ? {
      latitude: previous.latitude,
      longitude: previous.longitude,
      timestamp: new Date(previous.created_at).getTime(),
    } : null,
  });

  const existing = await queryOne<AttendanceRow>(
    `SELECT * FROM attendance WHERE user_id = $1 AND date_key = $2`,
    [userId, dateKey]
  );

  if (!existing?.check_in) {
    throw new Error("Anda belum absen masuk hari ini");
  }
  if (existing.check_out) {
    throw new Error("Anda sudah absen keluar hari ini");
  }

  const checkOut = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const hours = calcWorkingHours(existing.check_in, checkOut);

  // Check for early checkout (pulang_cepat)
  const endMins = parseTimeToMinutes(shift?.endTime) ?? 17 * 60;
  const outMins = now.getHours() * 60 + now.getMinutes();
  let finalStatus = existing.status;
  if (outMins < endMins && existing.status === "hadir") {
    finalStatus = "pulang_cepat";
  }

  // Auto-detect overtime if checkout is more than 30 minutes after shift end
  let overtimeHours = 0;
  if (data.autoOvertime && outMins > endMins + 30) {
    overtimeHours = Math.round((outMins - endMins) / 60 * 10) / 10;
    if (overtimeHours > 0) {
      // Create overtime request automatically
      await query(
        `INSERT INTO overtime_requests (user_id, date_key, start_time, end_time, duration_hours, reason, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, 'Auto-detected from checkout', 'pending', NOW(), NOW())`,
        [userId, dateKey, shift?.endTime ?? '17:00', checkOut, overtimeHours]
      );
    }
  }

  await query(
    `UPDATE attendance SET
      check_out = $1, check_out_photo = $2, location = $3,
      latitude = $4, longitude = $5, accuracy = $6,
      working_hours = $7, status = $8, updated_at = NOW()
     WHERE user_id = $9 AND date_key = $10`,
    [
      checkOut,
      data.photo,
      shortLocation(data.address),
      data.latitude,
      data.longitude,
      data.accuracy,
      hours,
      finalStatus,
      userId,
      dateKey,
    ]
  );

  return (await queryOne<AttendanceRow>(
    `SELECT * FROM attendance WHERE user_id = $1 AND date_key = $2`,
    [userId, dateKey]
  ))! && mapRow((await queryOne<AttendanceRow>(
    `SELECT * FROM attendance WHERE user_id = $1 AND date_key = $2`,
    [userId, dateKey]
  ))!);
}

export async function getAttendanceSummary(userId: number) {
  const { rows } = await query<{ status: string; count: string }>(
    `SELECT status, COUNT(*)::text AS count FROM attendance
     WHERE user_id = $1 GROUP BY status`,
    [userId]
  );
  const summary = { hadir: 0, telat: 0, izin: 0, cuti: 0, sakit: 0, absent: 0, wfh: 0 };
  for (const r of rows) {
    const key = r.status as keyof typeof summary;
    if (key in summary) summary[key] = Number(r.count);
  }
  return summary;
}

export async function autoMarkAbsent(dateKey?: string): Promise<{ markedCount: number; userIds: number[] }> {
  const targetDate = dateKey ?? toDateKey(new Date(Date.now() - 24 * 60 * 60 * 1000)); // default to yesterday
  
  // Get all active employees
  const { rows: users } = await query<{ id: number }>(
    `SELECT id FROM users WHERE status = 'active' AND role = 'employee'`
  );
  
  const markedUserIds: number[] = [];
  
  for (const user of users) {
    // Check if attendance already exists for this date
    const existing = await queryOne<{ id: number; status: string }>(
      `SELECT id, status FROM attendance WHERE user_id = $1 AND date_key = $2`,
      [user.id, targetDate]
    );
    
    if (existing) continue; // Already has attendance record
    
    // Check if user has approved leave for this date
    const leave = await queryOne<{ id: number }>(
      `SELECT id FROM leave_requests 
       WHERE user_id = $1 
         AND status = 'approved' 
         AND $2 BETWEEN start_date AND end_date`,
      [user.id, targetDate]
    );
    
    if (leave) continue; // Has approved leave
    
    // Check if it's a holiday
    const holiday = await getHolidayOnDate(targetDate);
    if (holiday) continue; // It's a holiday
    
    // Mark as absent
    await query(
      `INSERT INTO attendance (user_id, date_key, date_label, status, created_at, updated_at)
       VALUES ($1, $2, $3, 'absent', NOW(), NOW())`,
      [user.id, targetDate, formatRecordDate(new Date(targetDate + 'T00:00:00'))]
    );
    
    markedUserIds.push(user.id);
  }
  
  return { markedCount: markedUserIds.length, userIds: markedUserIds };
}

export interface AdminAttendanceInput {
  userId: number;
  dateKey: string;
  checkIn?: string | null;
  checkOut?: string | null;
  status: AttendanceRecord["status"];
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  checkInPhoto?: string | null;
  checkOutPhoto?: string | null;
  workingHours?: number | null;
}

export async function adminUpsertAttendance(
  adminId: number,
  data: AdminAttendanceInput
): Promise<AttendanceRecord> {
  const { userId, dateKey, checkIn, checkOut, status, location, latitude, longitude, accuracy, checkInPhoto, checkOutPhoto, workingHours } = data;
  
  const existing = await queryOne<AttendanceRow>(
    `SELECT * FROM attendance WHERE user_id = $1 AND date_key = $2`,
    [userId, dateKey]
  );

  if (existing) {
    await query(
      `UPDATE attendance SET
        check_in = COALESCE($1, check_in),
        check_out = COALESCE($2, check_out),
        status = $3,
        location = COALESCE($4, location),
        latitude = COALESCE($5, latitude),
        longitude = COALESCE($6, longitude),
        accuracy = COALESCE($7, accuracy),
        check_in_photo = COALESCE($8, check_in_photo),
        check_out_photo = COALESCE($9, check_out_photo),
        working_hours = COALESCE($10, working_hours),
        updated_at = NOW()
       WHERE user_id = $11 AND date_key = $12`,
      [checkIn, checkOut, status, location, latitude, longitude, accuracy, checkInPhoto, checkOutPhoto, workingHours, userId, dateKey]
    );
  } else {
    await query(
      `INSERT INTO attendance (
        user_id, date_key, date_label, check_in, check_out, status, location,
        latitude, longitude, accuracy, check_in_photo, check_out_photo, working_hours
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [userId, dateKey, formatRecordDate(new Date(dateKey + 'T00:00:00')), checkIn, checkOut, status, location, latitude, longitude, accuracy, checkInPhoto, checkOutPhoto, workingHours]
    );
  }

  // Log audit trail
  await query(
    `INSERT INTO attendance_audit_log (attendance_id, changed_by, field_name, old_value, new_value, changed_at)
     SELECT id, $1, 'manual_edit', $2, $3, NOW()
     FROM attendance WHERE user_id = $4 AND date_key = $5`,
    [adminId, JSON.stringify(existing), JSON.stringify(data), userId, dateKey]
  );

  return (await queryOne<AttendanceRow>(
    `SELECT * FROM attendance WHERE user_id = $1 AND date_key = $2`,
    [userId, dateKey]
  ))! && mapRow((await queryOne<AttendanceRow>(
    `SELECT * FROM attendance WHERE user_id = $1 AND date_key = $2`,
    [userId, dateKey]
  ))!);
}

export interface MonthlyAttendanceSummary {
  userId: number;
  fullname: string;
  year: number;
  month: number;
  totalDays: number;
  hadir: number;
  telat: number;
  pulangCepat: number;
  izin: number;
  cuti: number;
  sakit: number;
  absent: number;
  wfh: number;
  totalWorkingHours: number;
  overtimeHours: number;
}

export async function getMonthlyAttendanceSummary(
  userId: number,
  year: number,
  month: number
): Promise<MonthlyAttendanceSummary> {
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const endDate = `${year}-${String(month).padStart(2, '0')}-31`;
  
  const { rows } = await query<{
    status: string;
    count: string;
    total_hours: string;
  }>(
    `SELECT 
       status, 
       COUNT(*)::text AS count,
       COALESCE(SUM(working_hours), 0)::text AS total_hours
     FROM attendance 
     WHERE user_id = $1 
       AND date_key >= $2 
       AND date_key <= $3
     GROUP BY status`,
    [userId, startDate, endDate]
  );
  
  const summary: MonthlyAttendanceSummary = {
    userId,
    fullname: '',
    year,
    month,
    totalDays: 0,
    hadir: 0,
    telat: 0,
    pulangCepat: 0,
    izin: 0,
    cuti: 0,
    sakit: 0,
    absent: 0,
    wfh: 0,
    totalWorkingHours: 0,
    overtimeHours: 0,
  };
  
  for (const r of rows) {
    const key = r.status as keyof typeof summary;
    if (key in summary && key !== 'fullname' && key !== 'userId' && key !== 'year' && key !== 'month' && key !== 'totalWorkingHours' && key !== 'overtimeHours') {
      (summary as Record<string, number>)[key] = Number(r.count);
      summary.totalDays += Number(r.count);
    }
    summary.totalWorkingHours += Number(r.total_hours);
  }
  
  // Get overtime hours for the month
  const overtime = await queryOne<{ total: string }>(
    `SELECT COALESCE(SUM(duration_hours), 0)::text AS total 
     FROM overtime_requests 
     WHERE user_id = $1 
       AND status = 'approved'
       AND date_key >= $2 
       AND date_key <= $3`,
    [userId, startDate, endDate]
  );
  summary.overtimeHours = Number(overtime?.total ?? 0);
  
  // Get user fullname
  const user = await queryOne<{ fullname: string }>(
    `SELECT fullname FROM users WHERE id = $1`,
    [userId]
  );
  summary.fullname = user?.fullname ?? '';
  
  return summary;
}

export async function getAllMonthlyAttendanceSummaries(
  year: number,
  month: number
): Promise<MonthlyAttendanceSummary[]> {
  const { rows: users } = await query<{ id: number; fullname: string }>(
    `SELECT id, fullname FROM users WHERE status = 'active' AND role = 'employee'`
  );
  
  const summaries = await Promise.all(
    users.map(u => getMonthlyAttendanceSummary(u.id, year, month))
  );
  
  return summaries;
}
