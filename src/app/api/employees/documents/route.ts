import { z } from "zod";
import { getAuthUser, requireAuth } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { createDocument, listDocumentsForUser } from "@/lib/db/employee-hr-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 3 * 1024 * 1024;

const createSchema = z.object({
  docType: z.enum(["ktp", "ijazah", "npwp", "other"]),
  fileName: z.string().min(1),
  fileData: z.string().min(1),
  mimeType: z.string().min(1),
});

function estimateBase64Bytes(data: string) {
  const base64 = data.includes(",") ? data.split(",")[1] ?? data : data;
  return Math.ceil((base64.length * 3) / 4);
}

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const documents = await listDocumentsForUser(user.id);
    return jsonOk({ documents });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const body = createSchema.parse(await request.json());

    if (estimateBase64Bytes(body.fileData) > MAX_FILE_BYTES) {
      throw new Error("Ukuran file maksimal 3 MB");
    }

    const document = await createDocument({
      userId: user.id,
      docType: body.docType,
      fileName: body.fileName,
      fileData: body.fileData,
      mimeType: body.mimeType,
    });
    return jsonOk({ document });
  } catch (err) {
    return handleApiError(err);
  }
}
