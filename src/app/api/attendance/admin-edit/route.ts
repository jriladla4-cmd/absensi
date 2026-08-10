import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { adminUpsertAttendance } from "@/lib/db/attendance-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const upsertSchema = z.object({
  userId: z.number(),
  dateKey: z.string().min(1),
  checkIn: z.string().nullable().optional(),
  checkOut: z.string().nullable().optional(),
  status: z.enum(["hadir", "telat", "izin", "cuti", "sakit", "absent", "wfh", "pulang_cepat"]),
  location: z.string().nullable().optional(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  accuracy: z.number().nullable().optional(),
  checkInPhoto: z.string().nullable().optional(),
  checkOutPhoto: z.string().nullable().optional(),
  workingHours: z.number().nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const body = upsertSchema.parse(await request.json());
    const record = await adminUpsertAttendance(user.id, body);
    return jsonOk({ record });
  } catch (err) {
    return handleApiError(err);
  }
}