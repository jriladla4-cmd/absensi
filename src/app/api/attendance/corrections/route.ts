import { z } from "zod";
import { getAuthUser, requireAuth } from "@/lib/auth";
import {
  listCorrectionsForUser,
  listAllCorrections,
  createCorrection,
} from "@/lib/db/attendance-corrections-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  attendanceId: z.number().optional(),
  dateKey: z.string().min(1),
  correctionType: z.enum(["check_in", "check_out", "both", "status", "location"]),
  requestedCheckIn: z.string().optional(),
  requestedCheckOut: z.string().optional(),
  requestedStatus: z.enum(["hadir", "telat", "izin", "cuti", "sakit", "absent", "wfh", "pulang_cepat"]).optional(),
  requestedLocation: z.string().optional(),
  requestedLatitude: z.number().optional(),
  requestedLongitude: z.number().optional(),
  reason: z.string().min(3),
  attachment: z.string().optional(),
});

export async function GET(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    const records = user.role === "admin"
      ? await listAllCorrections()
      : await listCorrectionsForUser(user.id);
    return jsonOk({ records });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    const body = createSchema.parse(await request.json());
    const record = await createCorrection(user.id, body);
    return jsonOk({ record });
  } catch (err) {
    return handleApiError(err);
  }
}