import { query, queryOne } from "@/lib/pg";
import { createNotification, notifyAdmins } from "@/lib/db/notifications-db";
import { ApiError } from "@/lib/api-error";
import {
  assertReceiptSize,
  assertReimbursementTransition,
  type ReimAuditAction,
  type ReimDbStatus,
} from "@/features/reimbursement/transitions";

export interface ReimbursementItem {
  desc: string;
  amount: number;
}

export interface ReimbursementRecord {
  id: number;
  userId: number;
  fullname?: string;
  title: string;
  description: string | null;
  amount: number;
  advance: number;
  expenseDate: string | null;
  items: ReimbursementItem[];
  receipt: string | null;
  receiptName: string | null;
  status: string;
  decisionNote: string | null;
  createdAt: string;
}

export type ReimbursementWriteData = {
  title: string;
  description?: string;
  amount: number;
  advance?: number;
  expenseDate?: string;
  items?: ReimbursementItem[];
  receipt?: string;
  receiptName?: string;
  status?: "draft" | "pending";
};

export type ReimbursementAuditActor = {
  userId: number;
  fullname: string;
  role: string;
};

export type ReimbursementAuditEntry = {
  id: number;
  reimbursementId: number;
  actorUserId: number | null;
  actorName: string | null;
  actorRole: string | null;
  action: ReimAuditAction;
  fromStatus: string | null;
  toStatus: string | null;
  note: string | null;
  createdAt: string;
};

function parseItems(raw: unknown, fallbackTitle: string, fallbackAmount: number): ReimbursementItem[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw
      .map((it) => {
        const row = it as Record<string, unknown>;
        return {
          desc: String(row.desc ?? row.description ?? ""),
          amount: Number(row.amount ?? 0),
        };
      })
      .filter((it) => it.desc || it.amount > 0);
  }
  if (fallbackAmount > 0) {
    return [{ desc: fallbackTitle, amount: fallbackAmount }];
  }
  return [];
}

function mapReim(row: Record<string, unknown>): ReimbursementRecord {
  const title = row.title as string;
  const amount = Number(row.amount);
  return {
    id: row.id as number,
    userId: row.user_id as number,
    fullname: row.fullname as string | undefined,
    title,
    description: row.description as string | null,
    amount,
    advance: Number(row.advance ?? 0),
    expenseDate: (row.expense_date as string | null) ?? null,
    items: parseItems(row.items, title, amount),
    receipt: row.receipt as string | null,
    receiptName: (row.receipt_name as string | null) ?? null,
    status: row.status as string,
    decisionNote: row.decision_note as string | null,
    createdAt: row.created_at as string,
  };
}

function mapAudit(row: Record<string, unknown>): ReimbursementAuditEntry {
  return {
    id: row.id as number,
    reimbursementId: row.reimbursement_id as number,
    actorUserId: (row.actor_user_id as number | null) ?? null,
    actorName: (row.actor_name as string | null) ?? null,
    actorRole: (row.actor_role as string | null) ?? null,
    action: row.action as ReimAuditAction,
    fromStatus: (row.from_status as string | null) ?? null,
    toStatus: (row.to_status as string | null) ?? null,
    note: (row.note as string | null) ?? null,
    createdAt: row.created_at as string,
  };
}

async function resolveActor(actor: ReimbursementAuditActor | number): Promise<ReimbursementAuditActor> {
  if (typeof actor !== "number") return actor;
  const row = await queryOne<{ fullname: string; role: string }>(
    `SELECT fullname, role FROM users WHERE id = $1`,
    [actor]
  );
  return {
    userId: actor,
    fullname: row?.fullname ?? `User #${actor}`,
    role: row?.role ?? "employee",
  };
}

export async function appendReimbursementAudit(params: {
  reimbursementId: number;
  actor: ReimbursementAuditActor | number;
  action: ReimAuditAction;
  fromStatus?: string | null;
  toStatus?: string | null;
  note?: string | null;
}) {
  const actor = await resolveActor(params.actor);
  await query(
    `INSERT INTO reimbursement_audit
      (reimbursement_id, actor_user_id, actor_name, actor_role, action, from_status, to_status, note)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      params.reimbursementId,
      actor.userId,
      actor.fullname,
      actor.role,
      params.action,
      params.fromStatus ?? null,
      params.toStatus ?? null,
      params.note ?? null,
    ]
  );
}

export async function listReimbursementAudit(
  reimbursementId: number
): Promise<ReimbursementAuditEntry[]> {
  const { rows } = await query(
    `SELECT * FROM reimbursement_audit
     WHERE reimbursement_id = $1
     ORDER BY created_at ASC, id ASC`,
    [reimbursementId]
  );
  return rows.map(mapAudit);
}

export async function listReimbursementsForUser(userId: number) {
  const { rows } = await query(
    `SELECT * FROM reimbursement WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
  return rows.map(mapReim);
}

export async function listAllReimbursements(viewerId?: number) {
  const { rows } = await query(
    `SELECT r.*, u.fullname FROM reimbursement r
     JOIN users u ON u.id = r.user_id
     WHERE r.status <> 'draft' OR r.user_id = $1
     ORDER BY r.created_at DESC`,
    [viewerId ?? 0]
  );
  return rows.map(mapReim);
}

export async function getReimbursementById(id: number) {
  const row = await queryOne(
    `SELECT r.*, u.fullname FROM reimbursement r
     JOIN users u ON u.id = r.user_id
     WHERE r.id = $1`,
    [id]
  );
  return row ? mapReim(row) : null;
}

export async function createReimbursement(
  userId: number,
  data: ReimbursementWriteData,
  actor?: ReimbursementAuditActor
) {
  assertReceiptSize(data.receipt);
  const status: ReimDbStatus = data.status === "draft" ? "draft" : "pending";
  const items = data.items?.length
    ? data.items
    : data.amount > 0
      ? [{ desc: data.title, amount: data.amount }]
      : [];
  const amount = items.reduce((s, it) => s + Number(it.amount || 0), 0) || data.amount;

  if (status === "pending" && amount <= 0) {
    throw new ApiError(
      "REIMBURSEMENT_AMOUNT_REQUIRED",
      "Total reimbursement harus lebih dari 0",
      400
    );
  }

  const row = await queryOne(
    `INSERT INTO reimbursement
      (user_id, title, description, amount, advance, expense_date, items, receipt, receipt_name, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10)
     RETURNING *`,
    [
      userId,
      data.title,
      data.description ?? null,
      amount,
      data.advance ?? 0,
      data.expenseDate ?? null,
      JSON.stringify(items),
      data.receipt ?? null,
      data.receiptName ?? null,
      status,
    ]
  );

  const record = mapReim(row!);
  await appendReimbursementAudit({
    reimbursementId: record.id,
    actor: actor ?? userId,
    action: "created",
    fromStatus: null,
    toStatus: status,
  });

  if (status === "pending") {
    await appendReimbursementAudit({
      reimbursementId: record.id,
      actor: actor ?? userId,
      action: "submitted",
      fromStatus: "draft",
      toStatus: "pending",
      note: "Dikirim langsung saat dibuat",
    });
    await notifyAdmins(
      "Reimbursement Baru",
      `Pengajuan reimbursement "${data.title}" menunggu review.`,
      "approval"
    );
  }

  return record;
}

export async function updateReimbursement(
  id: number,
  userId: number,
  data: ReimbursementWriteData & { submit?: boolean },
  actor?: ReimbursementAuditActor
) {
  assertReceiptSize(data.receipt);
  const existing = await queryOne<{ user_id: number; status: string; title: string }>(
    `SELECT user_id, status, title FROM reimbursement WHERE id = $1`,
    [id]
  );
  if (!existing) {
    throw new ApiError("REIMBURSEMENT_NOT_FOUND", "Pengajuan tidak ditemukan", 404);
  }
  if (existing.user_id !== userId) {
    throw new ApiError("FORBIDDEN", "Tidak diizinkan mengubah pengajuan ini", 403);
  }

  assertReimbursementTransition(existing.status, "edit");

  const items = data.items?.length
    ? data.items
    : data.amount > 0
      ? [{ desc: data.title, amount: data.amount }]
      : [];
  const amount = items.reduce((s, it) => s + Number(it.amount || 0), 0) || data.amount;
  const willSubmit = Boolean(data.submit) || data.status === "pending";

  if (willSubmit) {
    assertReimbursementTransition(existing.status, "submit");
    if (amount <= 0) {
      throw new ApiError(
        "REIMBURSEMENT_AMOUNT_REQUIRED",
        "Total reimbursement harus lebih dari 0",
        400
      );
    }
  }

  const nextStatus: ReimDbStatus = willSubmit ? "pending" : "draft";

  const row = await queryOne(
    `UPDATE reimbursement SET
      title = $1,
      description = $2,
      amount = $3,
      advance = $4,
      expense_date = $5,
      items = $6::jsonb,
      receipt = $7,
      receipt_name = $8,
      status = $9,
      updated_at = NOW()
     WHERE id = $10
     RETURNING *`,
    [
      data.title,
      data.description ?? null,
      amount,
      data.advance ?? 0,
      data.expenseDate ?? null,
      JSON.stringify(items),
      data.receipt ?? null,
      data.receiptName ?? null,
      nextStatus,
      id,
    ]
  );

  await appendReimbursementAudit({
    reimbursementId: id,
    actor: actor ?? userId,
    action: "updated",
    fromStatus: existing.status,
    toStatus: nextStatus === existing.status ? existing.status : nextStatus,
    note: willSubmit ? null : "Draft diperbarui",
  });

  if (willSubmit && existing.status === "draft") {
    await appendReimbursementAudit({
      reimbursementId: id,
      actor: actor ?? userId,
      action: "submitted",
      fromStatus: "draft",
      toStatus: "pending",
    });
    await notifyAdmins(
      "Reimbursement Baru",
      `Pengajuan reimbursement "${data.title}" menunggu review.`,
      "approval"
    );
  }

  return mapReim(row!);
}

export async function submitDraftReimbursement(
  id: number,
  userId: number,
  actor?: ReimbursementAuditActor
) {
  const existing = await queryOne<{
    user_id: number;
    status: string;
    title: string;
    amount: number;
  }>(`SELECT user_id, status, title, amount FROM reimbursement WHERE id = $1`, [id]);

  if (!existing) {
    throw new ApiError("REIMBURSEMENT_NOT_FOUND", "Pengajuan tidak ditemukan", 404);
  }
  if (existing.user_id !== userId) {
    throw new ApiError("FORBIDDEN", "Tidak diizinkan mengubah pengajuan ini", 403);
  }

  assertReimbursementTransition(existing.status, "submit");

  if (Number(existing.amount) <= 0) {
    throw new ApiError(
      "REIMBURSEMENT_AMOUNT_REQUIRED",
      "Total reimbursement harus lebih dari 0",
      400
    );
  }

  await query(
    `UPDATE reimbursement SET status = 'pending', updated_at = NOW() WHERE id = $1`,
    [id]
  );

  await appendReimbursementAudit({
    reimbursementId: id,
    actor: actor ?? userId,
    action: "submitted",
    fromStatus: "draft",
    toStatus: "pending",
  });

  await notifyAdmins(
    "Reimbursement Baru",
    `Pengajuan reimbursement "${existing.title}" menunggu review.`,
    "approval"
  );

  return getReimbursementById(id);
}

export async function updateReimbursementStatus(
  id: number,
  adminId: number,
  status: "approved" | "rejected",
  decisionNote?: string,
  actor?: ReimbursementAuditActor
) {
  const existing = await queryOne<{ user_id: number; title: string; status: string }>(
    `SELECT user_id, title, status FROM reimbursement WHERE id = $1`,
    [id]
  );
  if (!existing) {
    throw new ApiError("REIMBURSEMENT_NOT_FOUND", "Pengajuan tidak ditemukan", 404);
  }

  const action = status === "approved" ? "approve" : "reject";
  assertReimbursementTransition(existing.status, action);

  await query(
    `UPDATE reimbursement SET status = $1, approved_by = $2, decision_note = $3, updated_at = NOW()
     WHERE id = $4`,
    [status, adminId, decisionNote ?? null, id]
  );

  await appendReimbursementAudit({
    reimbursementId: id,
    actor: actor ?? adminId,
    action: status === "approved" ? "approved" : "rejected",
    fromStatus: "pending",
    toStatus: status,
    note: decisionNote ?? null,
  });

  await createNotification(
    existing.user_id,
    status === "approved" ? "Reimbursement Disetujui" : "Reimbursement Ditolak",
    `"${existing.title}" telah ${status === "approved" ? "disetujui" : "ditolak"}${
      decisionNote ? `: ${decisionNote}` : "."
    }`,
    "approval"
  );

  return getReimbursementById(id);
}
