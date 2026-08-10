import { getAuthUser, requireAuth } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { getContractForUser } from "@/lib/db/employee-hr-db";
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
    const contractId = Number(id);
    if (!Number.isFinite(contractId)) return jsonError("ID tidak valid", 400);

    const contract = await getContractForUser(user.id, contractId);
    if (!contract) return jsonError("Kontrak tidak ditemukan", 404);
    if (!contract.fileData) return jsonError("File kontrak tidak tersedia", 404);

    return jsonOk({ contract });
  } catch (err) {
    return handleApiError(err);
  }
}
