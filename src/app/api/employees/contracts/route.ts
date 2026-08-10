import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { createContract, listContractsForUser } from "@/lib/db/employee-hr-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  userId: z.number().int().positive(),
  title: z.string().min(1),
  contractType: z.string().min(1).default("pkwt"),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  fileName: z.string().optional(),
  fileData: z.string().optional(),
  mimeType: z.string().optional(),
});

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const contracts = await listContractsForUser(user.id);
    return jsonOk({ contracts });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabase();
    const admin = requireAuth(await getAuthUser(request));
    requireAdmin(admin);
    const body = createSchema.parse(await request.json());
    const contract = await createContract({
      ...body,
      createdBy: admin.id,
    });
    return jsonOk({ contract });
  } catch (err) {
    return handleApiError(err);
  }
}
