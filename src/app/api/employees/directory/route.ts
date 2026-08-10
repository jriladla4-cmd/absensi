import { getAuthUser, requireAuth } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { listEmployeeDirectory } from "@/lib/db/users-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    requireAuth(await getAuthUser(request));
    const employees = await listEmployeeDirectory();
    return jsonOk({ employees });
  } catch (err) {
    return handleApiError(err);
  }
}
