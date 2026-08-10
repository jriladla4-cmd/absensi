import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { createDepartment, listDepartmentsWithPositions } from "@/lib/db/departments-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const departments = await listDepartmentsWithPositions();
    return jsonOk({ departments });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const body = createSchema.parse(await request.json());
    const department = await createDepartment(body.name, body.description);
    return jsonOk({ department });
  } catch (err) {
    return handleApiError(err);
  }
}
