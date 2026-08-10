import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { createRole, listRoles } from "@/lib/db/settings-db";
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
    const roles = await listRoles();
    return jsonOk({ roles });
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
    const role = await createRole(body.name, body.description);
    return jsonOk({ role });
  } catch (err) {
    return handleApiError(err);
  }
}
