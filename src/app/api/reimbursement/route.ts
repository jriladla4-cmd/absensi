import { z } from "zod";
import { ZodError } from "zod";
import { getAuthUser, requireAuth } from "@/lib/auth";
import {
  listReimbursementsForUser,
  listAllReimbursements,
  createReimbursement,
} from "@/lib/db/reimbursement-db";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { ApiError } from "@/lib/api-error";
import { ensureDatabase } from "@/lib/db/migrate";

export const dynamic = "force-dynamic";

const itemSchema = z.object({
  desc: z.string().min(1),
  amount: z.number().nonnegative(),
});

const createSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  amount: z.number().nonnegative().optional(),
  advance: z.number().nonnegative().optional(),
  expenseDate: z.string().optional(),
  items: z.array(itemSchema).optional(),
  receipt: z.string().optional(),
  receiptName: z.string().optional(),
  status: z.enum(["draft", "pending"]).optional(),
});

export async function GET(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const records =
      user.role === "admin"
        ? await listAllReimbursements(user.id)
        : await listReimbursementsForUser(user.id);
    return jsonOk({ records });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const body = createSchema.parse(await request.json());

    const items = body.items ?? [];
    const amount =
      body.amount ?? items.reduce((sum, it) => sum + it.amount, 0);

    if (body.status !== "draft" && amount <= 0) {
      throw new ApiError(
        "REIMBURSEMENT_AMOUNT_REQUIRED",
        "Total reimbursement harus lebih dari 0",
        400
      );
    }

    const record = await createReimbursement(
      user.id,
      {
        title: body.title,
        description: body.description,
        amount,
        advance: body.advance ?? 0,
        expenseDate: body.expenseDate,
        items,
        receipt: body.receipt,
        receiptName: body.receiptName,
        status: body.status ?? "pending",
      },
      { userId: user.id, fullname: user.fullname, role: user.role }
    );
    return jsonOk({ record });
  } catch (err) {
    if (err instanceof ZodError) {
      return jsonError(err.issues[0]?.message ?? "Validasi gagal", 400, "VALIDATION_ERROR");
    }
    return handleApiError(err);
  }
}
