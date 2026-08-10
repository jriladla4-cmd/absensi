import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { deleteOffice, updateOffice } from "@/lib/db/settings-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().min(1).optional(),
  address: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  radiusMeters: z.number().min(10).max(5000).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const { id } = await params;
    const body = patchSchema.parse(await request.json());
    const office = await updateOffice(Number(id), body);
    return jsonOk({ office });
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
    await deleteOffice(Number(id));
    return jsonOk({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
