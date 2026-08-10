import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { getAdminDocumentFile, verifyDocument } from "@/lib/db/employee-hr-db";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  status: z.enum(["verified", "rejected"]),
  notes: z.string().optional(),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const { id } = await params;
    const document = await getAdminDocumentFile(Number(id));
    if (!document) return jsonError("Dokumen tidak ditemukan", 404);
    return jsonOk({ document });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabase();
    const admin = requireAuth(await getAuthUser(request));
    requireAdmin(admin);
    const { id } = await params;
    const body = patchSchema.parse(await request.json());
    const document = await verifyDocument(Number(id), body.status, admin.id, body.notes);
    return jsonOk({ document });
  } catch (err) {
    return handleApiError(err);
  }
}
