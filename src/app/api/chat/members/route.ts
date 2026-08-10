import { getAuthUser, requireAuth } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { getCompanyRoomForUser, listRoomMembers } from "@/lib/db/chat-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const room = await getCompanyRoomForUser(user.id);
    if (!room) return jsonOk({ members: [] });
    const members = await listRoomMembers(room.id, user.id);
    return jsonOk({ room, members });
  } catch (err) {
    return handleApiError(err);
  }
}
