import { z } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import { ensureDatabase } from "@/lib/db/migrate";
import { importNationalHolidays } from "@/lib/db/settings-db";
import { NATIONAL_HOLIDAYS_2026 } from "@/features/settings/constants";
import { jsonOk, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  year: z.number().min(2020).max(2100),
});

export async function POST(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    requireAdmin(user);
    const { year } = bodySchema.parse(await request.json());
    const items = year === 2026 ? NATIONAL_HOLIDAYS_2026 : NATIONAL_HOLIDAYS_2026.map((h) => ({
      ...h,
      dateKey: h.dateKey.replace("2026", String(year)),
    }));
    const imported = await importNationalHolidays(year, items);
    return jsonOk({ imported });
  } catch (err) {
    return handleApiError(err);
  }
}
