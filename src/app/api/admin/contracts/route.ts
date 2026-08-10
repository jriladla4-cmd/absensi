import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { createContract, listAllContracts, deleteContract } from "@/lib/db/employee-hr-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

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

function estimateBase64Bytes(data: string) {
  const base64 = data.includes(",") ? data.split(",")[1] ?? data : data;
  return Math.ceil((base64.length * 3) / 4);
}

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const contracts = await listAllContracts();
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
    if (body.fileData && estimateBase64Bytes(body.fileData) > MAX_FILE_BYTES) {
      throw new Error("Ukuran file maksimal 5 MB");
    }
    const contract = await createContract({ ...body, createdBy: admin.id });
    return jsonOk({ contract });
  } catch (err) {
    return handleApiError(err);
  }
}
