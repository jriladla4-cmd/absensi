import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { updateUser, deleteUser } from "@/lib/db/users-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  fullname: z.string().optional(),
  phone: z.string().optional(),
  nik: z.string().optional(),
  address: z.string().optional(),
  departmentId: z.number().optional(),
  positionId: z.number().optional(),
  divisionId: z.number().nullable().optional(),
  status: z.enum(["active", "inactive"]).optional(),
  role: z.enum(["admin", "employee"]).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const { id } = await params;
    const body = patchSchema.parse(await request.json());
    await updateUser(Number(id), {
      fullname: body.fullname,
      phone: body.phone,
      nik: body.nik,
      address: body.address,
      departmentId: body.departmentId,
      positionId: body.positionId,
      divisionId: body.divisionId,
      status: body.status,
      role: body.role,
    });
    return jsonOk({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const { id } = await params;
    await deleteUser(Number(id));
    return jsonOk({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
