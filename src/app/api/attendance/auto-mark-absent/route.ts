import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { autoMarkAbsent } from "@/lib/db/attendance-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);

    const body = await request.json().catch(() => ({}));
    const dateKey = body.dateKey as string | undefined;

    const result = await autoMarkAbsent(dateKey);
    return jsonOk(result);
  } catch (err) {
    return handleApiError(err);
  }
}