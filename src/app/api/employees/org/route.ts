import { getAuthUser, requireAuth } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { listDepartmentsWithPositions } from "@/lib/db/departments-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    requireAuth(await getAuthUser(request));
    const departments = await listDepartmentsWithPositions();
    return jsonOk({ departments });
  } catch (err) {
    return handleApiError(err);
  }
}
