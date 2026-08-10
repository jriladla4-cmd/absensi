import { z } from "zod";
import { getAuthUser, requireAuth, findUserById } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { updateSelfProfile, toPublicUser } from "@/lib/db/users-db";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const MAX_PHOTO_CHARS = 900_000; // ~650KB binary after base64

const patchSchema = z.object({
  fullname: z.string().min(1).optional(),
  phone: z.string().optional(),
  profilePhoto: z
    .union([
      z.null(),
      z
        .string()
        .max(MAX_PHOTO_CHARS, "Foto terlalu besar (maks ~650KB)")
        .refine(
          (v) => v.startsWith("data:image/") && v.includes(";base64,"),
          "Format foto tidak valid"
        ),
    ])
    .optional(),
});

export async function GET(request: Request) {
  const user = await getAuthUser(request);
  if (!user) return jsonError("Unauthorized", 401);
  return jsonOk({ user: toPublicUser(user) });
}

export async function PATCH(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const body = patchSchema.parse(await request.json());
    await updateSelfProfile(user.id, body);
    const updated = await findUserById(user.id);
    if (!updated) throw new Error("User tidak ditemukan");
    return jsonOk({ user: toPublicUser(updated) });
  } catch (err) {
    return handleApiError(err);
  }
}
