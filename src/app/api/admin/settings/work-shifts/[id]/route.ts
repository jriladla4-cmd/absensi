import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { deleteWorkShift, updateWorkShift } from "@/lib/db/settings-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().min(1).optional(),
  startTime: z.string().min(1).optional(),
  endTime: z.string().min(1).optional(),
  lateToleranceMinutes: z.number().min(0).max(120).optional(),
  departmentId: z.number().nullable().optional(),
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
    const shift = await updateWorkShift(Number(id), body);
    return jsonOk({ shift });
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
    await deleteWorkShift(Number(id));
    return jsonOk({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
