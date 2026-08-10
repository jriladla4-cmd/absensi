import { query, queryOne } from "@/lib/pg";
import { createNotification, notifyAdmins } from "@/lib/db/notifications-db";

export interface OvertimeRecord {
  id: number;
  userId: number;
  fullname?: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  reason: string;
  attachment: string | null;
  status: string;
  decisionNote: string | null;
  createdAt: string;
}

function mapOvertime(row: Record<string, unknown>): OvertimeRecord {
  return {
    id: row.id as number,
    userId: row.user_id as number,
    fullname: row.fullname as string | undefined,
    dateKey: row.date_key as string,
    startTime: row.start_time as string,
    endTime: row.end_time as string,
    durationHours: Number(row.duration_hours ?? 0),
    reason: row.reason as string,
    attachment: row.attachment as string | null,
    status: row.status as string,
    decisionNote: row.decision_note as string | null,
    createdAt: row.created_at as string,
  };
}

export function calcOvertimeHours(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  const mins = eh * 60 + em - (sh * 60 + sm);
  return Math.max(0, Math.round((mins / 60) * 10) / 10);
}

export async function listOvertimeForUser(userId: number) {
  const { rows } = await query(
    `SELECT * FROM overtime_requests WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
  return rows.map(mapOvertime);
}

export async function listAllOvertime() {
  const { rows } = await query(
    `SELECT o.*, u.fullname FROM overtime_requests o
     JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC`
  );
  return rows.map(mapOvertime);
}

export async function createOvertime(
  userId: number,
  data: {
    dateKey: string;
    startTime: string;
    endTime: string;
    reason: string;
    attachment?: string;
  }
) {
  const durationHours = calcOvertimeHours(data.startTime, data.endTime);
  if (durationHours <= 0) {
    throw new Error("Jam selesai harus setelah jam mulai");
  }

  const row = await queryOne(
    `INSERT INTO overtime_requests (user_id, date_key, start_time, end_time, duration_hours, reason, attachment)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [
      userId,
      data.dateKey,
      data.startTime,
      data.endTime,
      durationHours,
      data.reason,
      data.attachment ?? null,
    ]
  );

  await notifyAdmins(
    "Pengajuan Lembur Baru",
    `Ada pengajuan lembur baru menunggu review.`,
    "approval"
  );

  return mapOvertime(row!);
}

export async function updateOvertimeStatus(
  id: number,
  adminId: number,
  status: "approved" | "rejected",
  decisionNote?: string
) {
  const existing = await queryOne<{ user_id: number; date_key: string }>(
    `SELECT user_id, date_key FROM overtime_requests WHERE id = $1`,
    [id]
  );
  if (!existing) throw new Error("Pengajuan lembur tidak ditemukan");

  await query(
    `UPDATE overtime_requests SET status = $1, approved_by = $2, decision_note = $3, updated_at = NOW()
     WHERE id = $4`,
    [status, adminId, decisionNote ?? null, id]
  );

  await createNotification(
    existing.user_id,
    status === "approved" ? "Lembur Disetujui" : "Lembur Ditolak",
    `Pengajuan lembur Anda (${existing.date_key}) telah ${status === "approved" ? "disetujui" : "ditolak"}.`,
    "approval"
  );

  const row = await queryOne(`SELECT * FROM overtime_requests WHERE id = $1`, [id]);
  return mapOvertime(row!);
}
