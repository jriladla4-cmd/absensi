import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { listAllDocuments } from "@/lib/db/employee-hr-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const url = new URL(request.url);
    const status = url.searchParams.get("status") ?? "all";
    const documents = await listAllDocuments(status);
    return jsonOk({ documents });
  } catch (err) {
    return handleApiError(err);
  }
}
