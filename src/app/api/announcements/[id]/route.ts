import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import {
  updateAnnouncement,
  deleteAnnouncement,
} from "@/lib/db/announcements-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  title: z.string().optional(),
  body: z.string().optional(),
  priority: z.enum(["normal", "important", "urgent"]).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const { id } = await params;
    const body = patchSchema.parse(await request.json());
    const updated = await updateAnnouncement(Number(id), body);
    return jsonOk({
      announcement: {
        id: updated.id,
        title: updated.title,
        body: updated.body,
        priority: updated.priority,
        status: updated.status,
        authorName: updated.authorName,
        publishedAt: updated.publishedAt,
        createdAt: updated.createdAt,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const { id } = await params;
    await deleteAnnouncement(Number(id));
    return jsonOk({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
