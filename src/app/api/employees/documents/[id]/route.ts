import { getAuthUser, requireAuth } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { getDocumentForUser } from "@/lib/db/employee-hr-db";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const { id } = await params;
    const documentId = Number(id);
    if (!Number.isFinite(documentId)) return jsonError("ID tidak valid", 400);

    const document = await getDocumentForUser(user.id, documentId);
    if (!document) return jsonError("Dokumen tidak ditemukan", 404);

    return jsonOk({ document });
  } catch (err) {
    return handleApiError(err);
  }
}
