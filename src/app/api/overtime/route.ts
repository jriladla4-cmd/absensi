import { z } from "zod";
import { getAuthUser, requireAuth } from "@/lib/auth";
import { listOvertimeForUser, listAllOvertime, createOvertime } from "@/lib/db/overtime-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  dateKey: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  reason: z.string().min(3),
  attachment: z.string().optional(),
});

export async function GET(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    const records =
      user.role === "admin"
        ? await listAllOvertime()
        : await listOvertimeForUser(user.id);
    return jsonOk({ records });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    const body = createSchema.parse(await request.json());
    const record = await createOvertime(user.id, body);
    return jsonOk({ record });
  } catch (err) {
    return handleApiError(err);
  }
}
