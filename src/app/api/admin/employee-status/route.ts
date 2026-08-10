import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import {
  changeEmploymentStatus,
  listEmployeeStatuses,
  listStatusHistory,
} from "@/lib/db/employee-status-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const changeSchema = z.object({
  userId: z.number().int().positive(),
  employmentStatus: z.enum(["active", "cuti", "resign", "phk", "probation"]),
  note: z.string().optional(),
});

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const url = new URL(request.url);
    const userId = url.searchParams.get("userId");
    if (userId) {
      const history = await listStatusHistory(Number(userId));
      return jsonOk({ history });
    }
    const employees = await listEmployeeStatuses();
    return jsonOk({ employees });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabase();
    const admin = requireAuth(await getAuthUser(request));
    requireAdmin(admin);
    const body = changeSchema.parse(await request.json());
    await changeEmploymentStatus(body.userId, body.employmentStatus, admin.id, body.note);
    return jsonOk({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
