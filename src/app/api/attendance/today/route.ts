import { getAuthUser, requireAuth } from "@/lib/auth";
import {
  getTodayAttendance,
  getAttendanceSummary,
  getAttendanceTodayMeta,
} from "@/lib/db/attendance-db";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = requireAuth(await getAuthUser(request));
    const [record, summary, meta] = await Promise.all([
      getTodayAttendance(user.id),
      getAttendanceSummary(user.id),
      getAttendanceTodayMeta(user.id),
    ]);
    return jsonOk({
      record,
      summary,
      holiday: meta.holiday,
      workShift: meta.workShift,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
