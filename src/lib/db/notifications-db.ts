import { query, queryOne } from "@/lib/pg";
import { resolveWorkShiftForUser } from "@/lib/db/settings-db";
import { toDateKey } from "@/features/attendance/utils";

export async function createNotification(
  userId: number,
  title: string,
  message: string,
  type = "system"
) {
  await query(
    `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, $4)`,
    [userId, title, message, type]
  );
}

export async function listNotifications(userId: number) {
  const { rows } = await query<{
    id: number;
    title: string;
    message: string;
    type: string;
    is_read: boolean;
    created_at: string;
  }>(
    `SELECT id, title, message, type, is_read, created_at
     FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
    [userId]
  );
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    body: r.message,
    type: r.type,
    read: r.is_read,
    time: new Date(r.created_at).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }),
  }));
}

export async function markNotificationRead(userId: number, id: number) {
  await query(
    `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
}

export async function markAllNotificationsRead(userId: number) {
  await query(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1`, [userId]);
}

export async function notifyAdmins(title: string, message: string, type = "approval") {
  const { rows } = await query<{ id: number }>(
    `SELECT id FROM users WHERE role = 'admin' AND status = 'active'`
  );
  for (const admin of rows) {
    await createNotification(admin.id, title, message, type);
  }
}

export async function listAdmins() {
  const { rows } = await query<{ id: number }>(
    `SELECT id FROM users WHERE role = 'admin' AND status = 'active'`
  );
  return rows;
}

/** Send check-in reminder to users who haven't checked in yet */
export async function sendCheckInReminders(): Promise<{ sent: number; userIds: number[] }> {
  const todayKey = toDateKey(new Date());
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  
  // Get all active employees
  const { rows: users } = await query<{ id: number; fullname: string }>(
    `SELECT id, fullname FROM users WHERE status = 'active' AND role = 'employee'`
  );
  
  const sentUserIds: number[] = [];
  
  for (const user of users) {
    // Check if already checked in today
    const existing = await queryOne<{ id: number }>(
      `SELECT id FROM attendance WHERE user_id = $1 AND date_key = $2 AND check_in IS NOT NULL`,
      [user.id, todayKey]
    );
    
    if (existing) continue; // Already checked in
    
    // Check if on leave
    const leave = await queryOne<{ id: number }>(
      `SELECT id FROM leave_requests 
       WHERE user_id = $1 
         AND status = 'approved' 
         AND $2 BETWEEN start_date AND end_date`,
      [user.id, todayKey]
    );
    
    if (leave) continue; // On leave
    
    // Check if holiday
    const holiday = await queryOne<{ id: number }>(
      `SELECT id FROM holidays WHERE date_key = $1`,
      [todayKey]
    );
    
    if (holiday) continue; // Holiday
    
    // Get user's shift to determine reminder time
    const shift = await resolveWorkShiftForUser(user.id);
    const shiftStartMinutes = shift ? parseTimeToMinutes(shift.startTime) ?? 480 : 480; // Default 08:00
    const reminderMinutes = shiftStartMinutes + 15; // 15 minutes after shift start
    
    // Only send reminder if it's around the reminder time (within 30 min window)
    if (currentMinutes >= reminderMinutes && currentMinutes <= reminderMinutes + 30) {
      await createNotification(
        user.id,
        "Pengingat Absen Masuk",
        `Anda belum absen masuk. Jam masuk shift: ${shift?.startTime ?? '08:00'}. Seggera lakukan absensi!`,
        "reminder"
      );
      sentUserIds.push(user.id);
    }
  }
  
  return { sent: sentUserIds.length, userIds: sentUserIds };
}

/** Send check-out reminder to users who checked in but haven't checked out */
export async function sendCheckOutReminders(): Promise<{ sent: number; userIds: number[] }> {
  const todayKey = toDateKey(new Date());
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  
  // Get users who checked in but haven't checked out
  const { rows: users } = await query<{ 
    user_id: number; 
    check_in: string;
    fullname: string 
  }>(
    `SELECT a.user_id, a.check_in, u.fullname 
     FROM attendance a
     JOIN users u ON u.id = a.user_id
     WHERE a.date_key = $1 
       AND a.check_in IS NOT NULL 
       AND a.check_out IS NULL
       AND u.status = 'active' 
       AND u.role = 'employee'`,
    [todayKey]
  );
  
  const sentUserIds: number[] = [];
  
  for (const user of users) {
    // Get user's shift
    const shift = await resolveWorkShiftForUser(user.user_id);
    const shiftEndMinutes = shift ? parseTimeToMinutes(shift.endTime) ?? 1020 : 1020; // Default 17:00
    const reminderMinutes = shiftEndMinutes - 15; // 15 minutes before shift end
    
    // Only send reminder if it's around the reminder time (within 30 min window)
    if (currentMinutes >= reminderMinutes && currentMinutes <= reminderMinutes + 30) {
      await createNotification(
        user.user_id,
        "Pengingat Absen Keluar",
        `Waktu pulang sebentar lagi (${shift?.endTime ?? '17:00'}). Jangan lupa absen keluar!`,
        "reminder"
      );
      sentUserIds.push(user.user_id);
    }
  }
  
  return { sent: sentUserIds.length, userIds: sentUserIds };
}

function parseTimeToMinutes(time: string | null | undefined): number | null {
  if (!time) return null;
  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  return parseInt(match[1]) * 60 + parseInt(match[2]);
}
