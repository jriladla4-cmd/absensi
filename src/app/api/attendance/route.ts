import { z } from "zod";
import { getAuthUser, requireAuth } from "@/lib/auth";
import {
  listAttendanceForUser,
  listAllAttendance,
  recordCheckIn,
  recordCheckOut,
} from "@/lib/db/attendance-db";
import { createNotification } from "@/lib/db/notifications-db";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { checkLivenessServerSide } from "@/lib/liveness-check";

export const dynamic = "force-dynamic";

const postSchema = z.object({
  type: z.enum(["masuk", "keluar"]),
  photo: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  accuracy: z.number(),
  address: z.string().min(1),
  altitude: z.number().optional(),
  speed: z.number().optional(),
  heading: z.number().optional(),
  timestamp: z.number().optional(),
  livenessData: z.object({
    confidence: z.number().optional(),
    checks: z.any().optional(),
  }).optional(),
});

async function validateLiveness(photoBase64: string): Promise<{ valid: boolean; error?: string }> {
  try {
    // Convert base64 to buffer
    const base64Data = photoBase64.replace(/^data:image\/[a-z]+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    
    const result = await checkLivenessServerSide(buffer);
    
    if (!result.isLive || result.confidence < 60) {
      return { 
        valid: false, 
        error: `Liveness check gagal: ${result.warnings.join(", ")} (Confidence: ${result.confidence}%)` 
      };
    }
    
    return { valid: true };
  } catch (error) {
    return { valid: false, error: `Liveness validation error: ${error}` };
  }
}

export async function GET(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    const records =
      user.role === "admin"
        ? await listAllAttendance()
        : await listAttendanceForUser(user.id);
    return jsonOk({ records });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    if (user.role !== "employee") {
      return jsonError(
        "Admin tidak melakukan absen masuk/pulang. Gunakan Rekap Absensi untuk memantau karyawan.",
        403
      );
    }

    const body = postSchema.parse(await request.json());
    
    // Validate liveness for check-in (optional for check-out)
    if (body.type === "masuk" && body.photo) {
      const livenessResult = await validateLiveness(body.photo);
      if (!livenessResult.valid) {
        return jsonError(livenessResult.error!, 400);
      }
    }
    
    const payload = {
      photo: body.photo,
      latitude: body.latitude,
      longitude: body.longitude,
      accuracy: body.accuracy,
      address: body.address,
      altitude: body.altitude,
      speed: body.speed,
      heading: body.heading,
      timestamp: body.timestamp,
    };

    const record =
      body.type === "masuk"
        ? await recordCheckIn(user.id, payload)
        : await recordCheckOut(user.id, payload);

    await createNotification(
      user.id,
      body.type === "masuk" ? "Check In Berhasil" : "Check Out Berhasil",
      `Absensi ${body.type === "masuk" ? "masuk" : "keluar"} tercatat pada ${record.checkIn ?? record.checkOut}.`,
      "attendance"
    );

    return jsonOk({ record });
  } catch (err) {
    return handleApiError(err);
  }
}
