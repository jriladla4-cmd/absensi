import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { sendCheckInReminders, sendCheckOutReminders } from "@/lib/db/notifications-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);

    const body = await request.json().catch(() => ({}));
    const type = body.type as "check_in" | "check_out" | "both" | undefined;

    let result;
    if (type === "check_in") {
      result = await sendCheckInReminders();
    } else if (type === "check_out") {
      result = await sendCheckOutReminders();
    } else {
      const [checkIn, checkOut] = await Promise.all([
        sendCheckInReminders(),
        sendCheckOutReminders(),
      ]);
      result = {
        checkIn,
        checkOut,
        totalSent: checkIn.sent + checkOut.sent,
      };
    }

    return jsonOk(result);
  } catch (err) {
    return handleApiError(err);
  }
}