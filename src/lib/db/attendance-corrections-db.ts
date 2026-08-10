import { query, queryOne } from "@/lib/pg";
import { createNotification } from "@/lib/db/notifications-db";
import type { AttendanceRecord } from "@/types/attendance";

export interface AttendanceCorrection {
  id: number;
  userId: number;
  attendanceId: number | null;
  dateKey: string;
  correctionType: "check_in" | "check_out" | "both" | "status" | "location";
  requestedCheckIn: string | null;
  requestedCheckOut: string | null;
  requestedStatus: AttendanceRecord["status"] | null;
  requestedLocation: string | null;
  requestedLatitude: number | null;
  requestedLongitude: number | null;
  reason: string;
  attachment: string | null;
  status: "pending" | "approved" | "rejected";
  reviewedBy: number | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
  fullname?: string;
}

function mapCorrection(row: Record<string, unknown>): AttendanceCorrection {
  return {
    id: row.id as number,
    userId: row.user_id as number,
    attendanceId: row.attendance_id as number | null,
    dateKey: row.date_key as string,
    correctionType: row.correction_type as AttendanceCorrection["correctionType"],
    requestedCheckIn: row.requested_check_in as string | null,
    requestedCheckOut: row.requested_check_out as string | null,
    requestedStatus: row.requested_status as AttendanceRecord["status"] | null,
    requestedLocation: row.requested_location as string | null,
    requestedLatitude: row.requested_latitude as number | null,
    requestedLongitude: row.requested_longitude as number | null,
    reason: row.reason as string,
    attachment: row.attachment as string | null,
    status: row.status as AttendanceCorrection["status"],
    reviewedBy: row.reviewed_by as number | null,
    reviewNote: row.review_note as string | null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    fullname: row.fullname as string | undefined,
  };
}

export async function listCorrectionsForUser(userId: number): Promise<AttendanceCorrection[]> {
  const { rows } = await query(
    `SELECT ac.*, u.fullname FROM attendance_corrections ac
     JOIN users u ON u.id = ac.user_id
     WHERE ac.user_id = $1
     ORDER BY ac.created_at DESC`,
    [userId]
  );
  return rows.map(mapCorrection);
}

export async function listAllCorrections(): Promise<AttendanceCorrection[]> {
  const { rows } = await query(
    `SELECT ac.*, u.fullname FROM attendance_corrections ac
     JOIN users u ON u.id = ac.user_id
     ORDER BY ac.created_at DESC`
  );
  return rows.map(mapCorrection);
}

export async function createCorrection(
  userId: number,
  data: {
    attendanceId?: number;
    dateKey: string;
    correctionType: "check_in" | "check_out" | "both" | "status" | "location";
    requestedCheckIn?: string;
    requestedCheckOut?: string;
    requestedStatus?: AttendanceRecord["status"];
    requestedLocation?: string;
    requestedLatitude?: number;
    requestedLongitude?: number;
    reason: string;
    attachment?: string;
  }
): Promise<AttendanceCorrection> {
  const row = await queryOne(
    `INSERT INTO attendance_corrections (
      user_id, attendance_id, date_key, correction_type,
      requested_check_in, requested_check_out, requested_status,
      requested_location, requested_latitude, requested_longitude,
      reason, attachment
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING *`,
    [
      userId,
      data.attendanceId ?? null,
      data.dateKey,
      data.correctionType,
      data.requestedCheckIn ?? null,
      data.requestedCheckOut ?? null,
      data.requestedStatus ?? null,
      data.requestedLocation ?? null,
      data.requestedLatitude ?? null,
      data.requestedLongitude ?? null,
      data.reason,
      data.attachment ?? null,
    ]
  );
  await createNotification(
    userId,
    "Pengajuan Koreksi Absensi",
    `Pengajuan koreksi absensi untuk tanggal ${data.dateKey} telah dikirim.`,
    "approval"
  );
  return mapCorrection(row!);
}

export async function updateCorrectionStatus(
  id: number,
  adminId: number,
  status: "approved" | "rejected",
  reviewNote?: string
): Promise<AttendanceCorrection> {
  const existing = await queryOne<{
    id: number;
    user_id: number;
    attendance_id: number | null;
    date_key: string;
    correction_type: string;
    requested_check_in: string | null;
    requested_check_out: string | null;
    requested_status: string | null;
    requested_location: string | null;
    requested_latitude: number | null;
    requested_longitude: number | null;
  }>(`SELECT * FROM attendance_corrections WHERE id = $1`, [id]);
  
  if (!existing) throw new Error("Pengajuan koreksi tidak ditemukan");

  if (status === "approved") {
    // Apply the correction to attendance record
    await applyCorrection(existing);
  }

  await query(
    `UPDATE attendance_corrections SET status = $1, reviewed_by = $2, review_note = $3, updated_at = NOW()
     WHERE id = $4`,
    [status, adminId, reviewNote ?? null, id]
  );

  await createNotification(
    existing.user_id,
    status === "approved" ? "Koreksi Absensi Disetujui" : "Koreksi Absensi Ditolak",
    `Pengajuan koreksi absensi Anda telah ${status === "approved" ? "disetujui" : "ditolak"}.`,
    "approval"
  );

  const row = await queryOne(`SELECT * FROM attendance_corrections WHERE id = $1`, [id]);
  return mapCorrection(row!);
}

async function applyCorrection(correction: {
  user_id: number;
  attendance_id: number | null;
  date_key: string;
  correction_type: string;
  requested_check_in: string | null;
  requested_check_out: string | null;
  requested_status: string | null;
  requested_location: string | null;
  requested_latitude: number | null;
  requested_longitude: number | null;
}) {
  const { user_id, attendance_id, date_key, correction_type, requested_check_in, requested_check_out, requested_status, requested_location, requested_latitude, requested_longitude } = correction;

  if (attendance_id) {
    // Update existing attendance
    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (correction_type === "check_in" || correction_type === "both") {
      if (requested_check_in) {
        updates.push(`check_in = $${paramIndex++}`);
        values.push(requested_check_in);
      }
    }
    if (correction_type === "check_out" || correction_type === "both") {
      if (requested_check_out) {
        updates.push(`check_out = $${paramIndex++}`);
        values.push(requested_check_out);
      }
    }
    if (correction_type === "status" && requested_status) {
      updates.push(`status = $${paramIndex++}`);
      values.push(requested_status);
    }
    if (correction_type === "location") {
      if (requested_location) {
        updates.push(`location = $${paramIndex++}`);
        values.push(requested_location);
      }
      if (requested_latitude != null) {
        updates.push(`latitude = $${paramIndex++}`);
        values.push(requested_latitude);
      }
      if (requested_longitude != null) {
        updates.push(`longitude = $${paramIndex++}`);
        values.push(requested_longitude);
      }
    }

    if (updates.length > 0) {
      updates.push(`updated_at = NOW()`);
      values.push(attendance_id, date_key);
      await query(
        `UPDATE attendance SET ${updates.join(", ")} WHERE id = $${paramIndex++} AND date_key = $${paramIndex}`,
        values
      );
    }
  } else {
    // Create new attendance record
    const insertFields: string[] = ["user_id", "date_key", "date_label", "status"];
    const insertValues: unknown[] = [user_id, date_key, date_key, requested_status ?? "hadir"];
    let paramIndex = insertValues.length + 1;

    if (requested_check_in) {
      insertFields.push("check_in");
      insertValues.push(requested_check_in);
    }
    if (requested_check_out) {
      insertFields.push("check_out");
      insertValues.push(requested_check_out);
    }
    if (requested_location) {
      insertFields.push("location");
      insertValues.push(requested_location);
    }
    if (requested_latitude != null) {
      insertFields.push("latitude");
      insertValues.push(requested_latitude);
    }
    if (requested_longitude != null) {
      insertFields.push("longitude");
      insertValues.push(requested_longitude);
    }

    const placeholders = insertValues.map((_, i) => `$${i + 1}`).join(", ");
    await query(
      `INSERT INTO attendance (${insertFields.join(", ")}) VALUES (${placeholders})`,
      insertValues
    );
  }
}