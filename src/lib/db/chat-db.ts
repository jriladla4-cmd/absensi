import { query, queryOne } from "@/lib/pg";
import { createNotification } from "@/lib/db/notifications-db";

export const COMPANY_ROOM_SLUG = "company-main";
export const COMPANY_ROOM_NAME = "Grup Perusahaan";

type MessageRow = {
  id: number;
  body: string;
  created_at: string;
  user_id: number;
  fullname: string;
  employee_id: string;
  profile_photo: string | null;
};

function formatMessageTime(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function mapMessage(row: MessageRow) {
  return {
    id: row.id,
    body: row.body,
    createdAt: row.created_at,
    time: formatMessageTime(row.created_at),
    author: {
      id: row.user_id,
      fullname: row.fullname,
      employeeId: row.employee_id,
      profilePhoto: row.profile_photo,
    },
  };
}

export async function ensureCompanyRoom() {
  const existing = await queryOne<{ id: number }>(
    `SELECT id FROM chat_rooms WHERE slug = $1`,
    [COMPANY_ROOM_SLUG]
  );
  if (existing) return existing.id;

  const created = await queryOne<{ id: number }>(
    `INSERT INTO chat_rooms (slug, name, type) VALUES ($1, $2, 'company') RETURNING id`,
    [COMPANY_ROOM_SLUG, COMPANY_ROOM_NAME]
  );
  return created!.id;
}

export async function syncAllActiveUsersToCompanyRoom() {
  const roomId = await ensureCompanyRoom();
  await query(
    `INSERT INTO chat_room_members (room_id, user_id)
     SELECT $1, id FROM users WHERE status = 'active'
     ON CONFLICT DO NOTHING`,
    [roomId]
  );
}

export async function ensureUserInCompanyRoom(userId: number) {
  const roomId = await ensureCompanyRoom();
  await query(
    `INSERT INTO chat_room_members (room_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [roomId, userId]
  );
}

export async function isRoomMember(roomId: number, userId: number) {
  const row = await queryOne<{ id: number }>(
    `SELECT room_id AS id FROM chat_room_members WHERE room_id = $1 AND user_id = $2`,
    [roomId, userId]
  );
  return !!row;
}

export async function getCompanyRoomForUser(userId: number) {
  await ensureUserInCompanyRoom(userId);
  const room = await queryOne<{
    id: number;
    name: string;
    slug: string;
    member_count: string;
  }>(
    `SELECT r.id, r.name, r.slug,
            (SELECT COUNT(*)::text FROM chat_room_members m WHERE m.room_id = r.id) AS member_count
     FROM chat_rooms r
     WHERE r.slug = $1`,
    [COMPANY_ROOM_SLUG]
  );
  if (!room) return null;
  return {
    id: room.id,
    name: room.name,
    slug: room.slug,
    memberCount: Number(room.member_count),
  };
}

export async function listRoomMessages(
  roomId: number,
  userId: number,
  opts: { afterId?: number; limit?: number } = {}
) {
  const member = await isRoomMember(roomId, userId);
  if (!member) throw new Error("Forbidden");

  const limit = Math.min(opts.limit ?? 50, 100);
  const params: (number | string)[] = [roomId];
  let afterClause = "";

  if (opts.afterId) {
    afterClause = `AND m.id > $2`;
    params.push(opts.afterId);
  }

  const limitParam = params.length + 1;
  params.push(limit);

  const { rows } = await query<MessageRow>(
    `SELECT m.id, m.body, m.created_at, m.user_id,
            u.fullname, u.employee_id, u.profile_photo
     FROM chat_messages m
     JOIN users u ON u.id = m.user_id
     WHERE m.room_id = $1 ${afterClause}
     ORDER BY m.id ASC
     LIMIT $${limitParam}`,
    params
  );

  return rows.map(mapMessage);
}

export async function listRecentRoomMessages(roomId: number, userId: number, limit = 50) {
  const member = await isRoomMember(roomId, userId);
  if (!member) throw new Error("Forbidden");

  const capped = Math.min(limit, 100);
  const { rows } = await query<MessageRow>(
    `SELECT m.id, m.body, m.created_at, m.user_id,
            u.fullname, u.employee_id, u.profile_photo
     FROM chat_messages m
     JOIN users u ON u.id = m.user_id
     WHERE m.room_id = $1
     ORDER BY m.id DESC
     LIMIT $2`,
    [roomId, capped]
  );

  return rows.reverse().map(mapMessage);
}

export async function createRoomMessage(roomId: number, userId: number, body: string) {
  const member = await isRoomMember(roomId, userId);
  if (!member) throw new Error("Forbidden");

  const active = await queryOne<{ status: string }>(
    `SELECT status FROM users WHERE id = $1`,
    [userId]
  );
  if (active?.status !== "active") throw new Error("Akun tidak aktif");

  const inserted = await queryOne<{ id: number }>(
    `INSERT INTO chat_messages (room_id, user_id, body) VALUES ($1, $2, $3) RETURNING id`,
    [roomId, userId, body.trim()]
  );
  if (!inserted) throw new Error("Gagal mengirim pesan");

  const members = await listRoomMembers(roomId, userId);
  const sender = members.find((m) => m.id === userId);
  const room = await queryOne<{ name: string }>(`SELECT name FROM chat_rooms WHERE id = $1`, [roomId]);
  if (sender && room) {
    await notifyMentionedUsers(sender.fullname, room.name, body.trim(), members, userId);
  }

  const { rows } = await query<MessageRow>(
    `SELECT m.id, m.body, m.created_at, m.user_id,
            u.fullname, u.employee_id, u.profile_photo
     FROM chat_messages m
     JOIN users u ON u.id = m.user_id
     WHERE m.id = $1`,
    [inserted.id]
  );

  return mapMessage(rows[0]);
}

export async function markRoomRead(roomId: number, userId: number) {
  await query(
    `UPDATE chat_room_members SET last_read_at = NOW() WHERE room_id = $1 AND user_id = $2`,
    [roomId, userId]
  );
}

type MemberRow = {
  id: number;
  fullname: string;
  employee_id: string;
  role: string;
  profile_photo: string | null;
  department_name: string | null;
  position_name: string | null;
};

function mapMember(row: MemberRow) {
  return {
    id: row.id,
    fullname: row.fullname,
    employeeId: row.employee_id,
    role: row.role as "admin" | "employee",
    profilePhoto: row.profile_photo,
    department: row.department_name,
    position: row.position_name,
  };
}

export async function listRoomMembers(roomId: number, userId: number) {
  const member = await isRoomMember(roomId, userId);
  if (!member) throw new Error("Forbidden");

  const { rows } = await query<MemberRow>(
    `SELECT u.id, u.fullname, u.employee_id, u.role, u.profile_photo,
            d.name AS department_name, p.name AS position_name
     FROM chat_room_members m
     JOIN users u ON u.id = m.user_id
     LEFT JOIN departments d ON d.id = u.department_id
     LEFT JOIN positions p ON p.id = u.position_id
     WHERE m.room_id = $1 AND u.status = 'active'
     ORDER BY u.fullname`,
    [roomId]
  );

  return rows.map(mapMember);
}

export function extractMentionedUserIds(
  body: string,
  members: Array<{ id: number; fullname: string }>,
  excludeUserId?: number
) {
  const ids = new Set<number>();
  const sorted = [...members].sort((a, b) => b.fullname.length - a.fullname.length);
  for (const m of sorted) {
    if (body.includes(`@${m.fullname}`)) ids.add(m.id);
  }
  if (excludeUserId) ids.delete(excludeUserId);
  return [...ids];
}

export async function notifyMentionedUsers(
  senderName: string,
  roomName: string,
  body: string,
  members: Array<{ id: number; fullname: string }>,
  senderId: number
) {
  const mentioned = extractMentionedUserIds(body, members, senderId);
  const preview = body.length > 80 ? `${body.slice(0, 80)}…` : body;
  for (const userId of mentioned) {
    await createNotification(
      userId,
      `${senderName} menyebut Anda di ${roomName}`,
      preview,
      "system"
    );
  }
}
