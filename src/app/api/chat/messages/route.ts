import { z } from "zod";
import { getAuthUser, requireAuth } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import {
  getCompanyRoomForUser,
  listRecentRoomMessages,
  listRoomMessages,
  createRoomMessage,
  markRoomRead,
} from "@/lib/db/chat-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const sendSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const room = await getCompanyRoomForUser(user.id);
    if (!room) return jsonOk({ messages: [] });

    const { searchParams } = new URL(request.url);
    const afterId = Number(searchParams.get("after") ?? 0);
    const limit = Number(searchParams.get("limit") ?? 50);

    const messages =
      afterId > 0
        ? await listRoomMessages(room.id, user.id, { afterId, limit })
        : await listRecentRoomMessages(room.id, user.id, limit);

    return jsonOk({ room, messages });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const room = await getCompanyRoomForUser(user.id);
    if (!room) throw new Error("Grup chat tidak ditemukan");

    const body = sendSchema.parse(await request.json());
    const message = await createRoomMessage(room.id, user.id, body.body);
    await markRoomRead(room.id, user.id);
    return jsonOk({ message });
  } catch (err) {
    return handleApiError(err);
  }
}
