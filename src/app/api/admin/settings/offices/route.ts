import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { createOffice, listOffices } from "@/lib/db/settings-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().min(1),
  address: z.string().optional(),
  latitude: z.number(),
  longitude: z.number(),
  radiusMeters: z.number().min(10).max(5000),
});

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const offices = await listOffices();
    return jsonOk({ offices });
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
    const office = await createOffice(body);
    return jsonOk({ office });
  } catch (err) {
    return handleApiError(err);
  }
}
