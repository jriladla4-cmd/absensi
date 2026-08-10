import { z } from "zod";
import { ZodError } from "zod";
import { getAuthUser, requireAuth, requireAdmin } from "@/lib/auth";
import {
  updateReimbursementStatus,
  updateReimbursement,
  submitDraftReimbursement,
  getReimbursementById,
  listReimbursementAudit,
} from "@/lib/db/reimbursement-db";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { ApiError } from "@/lib/api-error";
import { ensureDatabase } from "@/lib/db/migrate";

export const dynamic = "force-dynamic";

const itemSchema = z.object({
  desc: z.string().min(1),
  amount: z.number().nonnegative(),
});

const patchSchema = z.union([
  z.object({
    status: z.enum(["approved", "rejected"]),
    decisionNote: z.string().optional(),
  }),
  z.object({
    action: z.literal("submit"),
  }),
  z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    amount: z.number().nonnegative().optional(),
    advance: z.number().nonnegative().optional(),
    expenseDate: z.string().optional(),
    items: z.array(itemSchema).optional(),
    receipt: z.string().optional(),
    receiptName: z.string().optional(),
    status: z.enum(["draft", "pending"]).optional(),
    submit: z.boolean().optional(),
  }),
]);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const { id } = await params;
    const record = await getReimbursementById(Number(id));
    if (!record) {
      throw new ApiError("REIMBURSEMENT_NOT_FOUND", "Pengajuan tidak ditemukan", 404);
    }
    if (user.role !== "admin" && record.userId !== user.id) {
      throw new ApiError("FORBIDDEN", "Tidak diizinkan", 403);
    }
    const audit = await listReimbursementAudit(record.id);
    return jsonOk({ record, audit });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabase();
    const user = requireAuth(await getAuthUser(request));
    const { id } = await params;
    const reimId = Number(id);
    const body = patchSchema.parse(await request.json());
    const actor = { userId: user.id, fullname: user.fullname, role: user.role };

    if ("status" in body && (body.status === "approved" || body.status === "rejected")) {
      requireAdmin(user);
      const record = await updateReimbursementStatus(
        reimId,
        user.id,
        body.status,
        "decisionNote" in body ? body.decisionNote : undefined,
        actor
      );
      const audit = await listReimbursementAudit(reimId);
      return jsonOk({ record, audit });
    }

    if ("action" in body && body.action === "submit") {
      const record = await submitDraftReimbursement(reimId, user.id, actor);
      const audit = await listReimbursementAudit(reimId);
      return jsonOk({ record, audit });
    }

    if ("title" in body) {
      const items = body.items ?? [];
      const amount =
        body.amount ?? items.reduce((sum, it) => sum + it.amount, 0);
      const submit = Boolean(body.submit) || body.status === "pending";
      if (submit && amount <= 0) {
        throw new ApiError(
          "REIMBURSEMENT_AMOUNT_REQUIRED",
          "Total reimbursement harus lebih dari 0",
          400
        );
      }
      const record = await updateReimbursement(
        reimId,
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
          status: submit ? "pending" : "draft",
          submit,
        },
        actor
      );
      const audit = await listReimbursementAudit(reimId);
      return jsonOk({ record, audit });
    }

    return jsonError("Payload tidak valid", 400, "VALIDATION_ERROR");
  } catch (err) {
    if (err instanceof ZodError) {
      return jsonError(err.issues[0]?.message ?? "Validasi gagal", 400, "VALIDATION_ERROR");
    }
    return handleApiError(err);
  }
}
