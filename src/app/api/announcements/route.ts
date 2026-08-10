import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import {
  listAllAnnouncements,
  listPublishedAnnouncements,
  createAnnouncement,
} from "@/lib/db/announcements-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(3),
  priority: z.enum(["normal", "important", "urgent"]).optional(),
  publish: z.boolean().optional(),
});

function toPublicItem(r: {
  id: number;
  title: string;
  body: string;
  priority: string;
  status: string;
  authorName?: string;
  publishedAt: string | null;
  createdAt: string;
}) {
  return {
    id: r.id,
    title: r.title,
    body: r.body,
    priority: r.priority,
    status: r.status,
    authorName: r.authorName,
    publishedAt: r.publishedAt,
    createdAt: r.createdAt,
  };
}

export async function GET(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    const records =
      user.role === "admin"
        ? await listAllAnnouncements()
        : await listPublishedAnnouncements();
    return jsonOk({ announcements: records.map(toPublicItem) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const body = createSchema.parse(await request.json());
    const created = await createAnnouncement(user.id, body);
    return jsonOk({ announcement: toPublicItem(created) });
  } catch (err) {
    return handleApiError(err);
  }
}
