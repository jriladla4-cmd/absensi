import { query, queryOne } from "@/lib/pg";
import { createNotification, notifyAdmins } from "@/lib/db/notifications-db";
import {
  toDateKey,
  formatRecordDate,
} from "@/features/attendance/utils";
import { getHolidayOnDate } from "@/lib/db/settings-db";

export interface LeaveRecord {
  id: number;
  userId: number;
  fullname?: string;
  leaveType: string;
  reason: string;
  startDate: string;
  endDate: string;
  attachment: string | null;
  status: string;
  decisionNote: string | null;
  createdAt: string;
}

function mapLeave(row: Record<string, unknown>): LeaveRecord {
  return {
    id: row.id as number,
    userId: row.user_id as number,
    fullname: row.fullname as string | undefined,
    leaveType: row.leave_type as string,
    reason: row.reason as string,
    startDate: row.start_date as string,
    endDate: row.end_date as string,
    attachment: row.attachment as string | null,
    status: row.status as string,
    decisionNote: row.decision_note as string | null,
    createdAt: row.created_at as string,
  };
}

export async function listLeavesForUser(userId: number) {
  const { rows } = await query(
    `SELECT * FROM leave_requests WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
  return rows.map(mapLeave);
}

export async function listAllLeaves() {
  const { rows } = await query(
    `SELECT l.*, u.fullname FROM leave_requests l
     JOIN users u ON u.id = l.user_id ORDER BY l.created_at DESC`
  );
  return rows.map(mapLeave);
}

export async function createLeave(
  userId: number,
  data: {
    leaveType: string;
    reason: string;
    startDate: string;
    endDate: string;
    attachment?: string;
  }
) {
  const row = await queryOne(
    `INSERT INTO leave_requests (user_id, leave_type, reason, start_date, end_date, attachment)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [
      userId,
      data.leaveType.toLowerCase(),
      data.reason,
      data.startDate,
      data.endDate,
      data.attachment ?? null,
    ]
  );
  await notifyAdmins(
    "Pengajuan Izin Baru",
    `Ada pengajuan ${data.leaveType} baru menunggu review.`,
    "approval"
  );
  return mapLeave(row!);
}

export async function updateLeaveStatus(
  id: number,
  adminId: number,
  status: "approved" | "rejected",
  decisionNote?: string
) {
  const existing = await queryOne<{ user_id: number; leave_type: string; start_date: string; end_date: string }>(
    `SELECT user_id, leave_type, start_date, end_date FROM leave_requests WHERE id = $1`,
    [id]
  );
  if (!existing) throw new Error("Pengajuan tidak ditemukan");

  await query(
    `UPDATE leave_requests SET status = $1, approved_by = $2, decision_note = $3, updated_at = NOW()
     WHERE id = $4`,
    [status, adminId, decisionNote ?? null, id]
  );

  // If approved, create attendance records for each day in the leave range
  if (status === "approved") {
    await createAttendanceFromLeave(existing.user_id, existing.leave_type, existing.start_date, existing.end_date);
  }

  await createNotification(
    existing.user_id,
    status === "approved" ? "Pengajuan Disetujui" : "Pengajuan Ditolak",
    `Pengajuan ${existing.leave_type} Anda telah ${status === "approved" ? "disetujui" : "ditolak"}.`,
    "approval"
  );

  const row = await queryOne(`SELECT * FROM leave_requests WHERE id = $1`, [id]);
  return mapLeave(row!);
}

async function createAttendanceFromLeave(
  userId: number,
  leaveType: string,
  startDate: string,
  endDate: string
) {
  const start = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");
  
  // Map leave type to attendance status
  const statusMap: Record<string, string> = {
    cuti: "cuti",
    sakit: "sakit",
    izin: "izin",
    wfh: "wfh",
    dinas: "hadir", // Dinas luar counts as present
    "izin mendadak": "izin",
    "cuti khusus": "cuti",
  };
  const attendanceStatus = statusMap[leaveType.toLowerCase()] ?? "izin";

  let current = new Date(start);
  while (current <= end) {
    const dateKey = toDateKey(current);
    
    // Skip holidays
    const holiday = await getHolidayOnDate(dateKey);
    if (holiday) {
      current.setDate(current.getDate() + 1);
      continue;
    }
    
    // Check if attendance already exists
    const existing = await queryOne<{ id: number }>(
      `SELECT id FROM attendance WHERE user_id = $1 AND date_key = $2`,
      [userId, dateKey]
    );
    
    if (!existing) {
      await query(
        `INSERT INTO attendance (user_id, date_key, date_label, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), NOW())`,
        [userId, dateKey, formatRecordDate(current), attendanceStatus]
      );
    }
    
    current.setDate(current.getDate() + 1);
  }
}
