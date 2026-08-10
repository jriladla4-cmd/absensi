import { query, queryOne } from "@/lib/pg";
import { createNotification } from "@/lib/db/notifications-db";

export interface AnnouncementRecord {
  id: number;
  title: string;
  body: string;
  priority: "normal" | "important" | "urgent";
  status: "draft" | "published" | "archived";
  authorName?: string;
  publishedAt: string | null;
  createdAt: string;
}

function mapAnnouncement(row: Record<string, unknown>): AnnouncementRecord {
  return {
    id: row.id as number,
    title: row.title as string,
    body: row.body as string,
    priority: row.priority as AnnouncementRecord["priority"],
    status: row.status as AnnouncementRecord["status"],
    authorName: row.author_name as string | undefined,
    publishedAt: row.published_at as string | null,
    createdAt: row.created_at as string,
  };
}

async function notifyAllActiveUsers(title: string, message: string) {
  const { rows } = await query<{ id: number }>(
    `SELECT id FROM users WHERE status = 'active'`
  );
  for (const user of rows) {
    await createNotification(user.id, title, message, "announcement");
  }
}

export async function listPublishedAnnouncements() {
  const { rows } = await query(
    `SELECT a.*, u.fullname AS author_name FROM announcements a
     LEFT JOIN users u ON u.id = a.created_by
     WHERE a.status = 'published'
     ORDER BY a.published_at DESC NULLS LAST, a.created_at DESC`
  );
  return rows.map(mapAnnouncement);
}

export async function listAllAnnouncements() {
  const { rows } = await query(
    `SELECT a.*, u.fullname AS author_name FROM announcements a
     LEFT JOIN users u ON u.id = a.created_by
     ORDER BY a.created_at DESC`
  );
  return rows.map(mapAnnouncement);
}

export async function createAnnouncement(
  adminId: number,
  data: {
    title: string;
    body: string;
    priority?: "normal" | "important" | "urgent";
    publish?: boolean;
  }
) {
  const status = data.publish ? "published" : "draft";
  const row = await queryOne(
    `INSERT INTO announcements (title, body, priority, status, created_by, published_at)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [
      data.title,
      data.body,
      data.priority ?? "normal",
      status,
      adminId,
      data.publish ? new Date().toISOString() : null,
    ]
  );

  if (data.publish) {
    await notifyAllActiveUsers(data.title, data.body.slice(0, 200));
  }

  const full = await queryOne(
    `SELECT a.*, u.fullname AS author_name FROM announcements a
     LEFT JOIN users u ON u.id = a.created_by WHERE a.id = $1`,
    [row!.id]
  );
  return mapAnnouncement(full!);
}

export async function updateAnnouncement(
  id: number,
  data: Partial<{
    title: string;
    body: string;
    priority: "normal" | "important" | "urgent";
    status: "draft" | "published" | "archived";
  }>
) {
  const existing = await queryOne<{ status: string; title: string; body: string }>(
    `SELECT status, title, body FROM announcements WHERE id = $1`,
    [id]
  );
  if (!existing) throw new Error("Pengumuman tidak ditemukan");

  const newStatus = data.status ?? existing.status;
  const publishNow = existing.status !== "published" && newStatus === "published";

  await query(
    `UPDATE announcements SET
      title = COALESCE($1, title),
      body = COALESCE($2, body),
      priority = COALESCE($3, priority),
      status = COALESCE($4, status),
      published_at = CASE
        WHEN $5 THEN NOW()
        WHEN COALESCE($4, status) = 'draft' THEN NULL
        ELSE published_at
      END,
      updated_at = NOW()
     WHERE id = $6`,
    [
      data.title ?? null,
      data.body ?? null,
      data.priority ?? null,
      data.status ?? null,
      publishNow,
      id,
    ]
  );

  if (publishNow) {
    const title = data.title ?? existing.title;
    const body = data.body ?? existing.body;
    await notifyAllActiveUsers(title, body.slice(0, 200));
  }

  const row = await queryOne(
    `SELECT a.*, u.fullname AS author_name FROM announcements a
     LEFT JOIN users u ON u.id = a.created_by WHERE a.id = $1`,
    [id]
  );
  return mapAnnouncement(row!);
}

export async function deleteAnnouncement(id: number) {
  await query(`DELETE FROM announcements WHERE id = $1`, [id]);
}
