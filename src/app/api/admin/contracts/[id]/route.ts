import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { deleteContract, getAdminContractFile } from "@/lib/db/employee-hr-db";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const { id } = await params;
    const contract = await getAdminContractFile(Number(id));
    if (!contract?.fileData) return jsonError("File tidak ditemukan", 404);
    return jsonOk({ contract });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const { id } = await params;
    await deleteContract(Number(id));
    return jsonOk({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
