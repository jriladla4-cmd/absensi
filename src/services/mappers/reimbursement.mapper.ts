import type { Reimburse, ApiReimbursement } from "@/types/reimbursement";

function formatExpenseDate(dateKey: string | null | undefined, createdAt: string): string {
  const raw = dateKey || createdAt;
  const d = new Date(raw.includes("T") || raw.includes(" ") ? raw : `${raw}T00:00:00`);
  if (Number.isNaN(d.getTime())) {
    return raw;
  }
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function mapApiReimbursement(r: ApiReimbursement): Reimburse {
  const statusMap: Record<string, Reimburse["status"]> = {
    draft: "draft",
    pending: "in-progress",
    approved: "done",
    rejected: "done",
  };
  const advance = Number(r.advance ?? 0);
  const total = Number(r.amount ?? 0);
  const items =
    Array.isArray(r.items) && r.items.length > 0
      ? r.items.map((it) => ({ desc: it.desc, amount: Number(it.amount) }))
      : [{ desc: r.title, amount: total }];

  const dateKey =
    r.expenseDate ||
    (r.createdAt ? new Date(r.createdAt).toISOString().slice(0, 10) : "");

  return {
    id: `RMB-${r.id}`,
    userId: r.userId,
    date: formatExpenseDate(r.expenseDate, r.createdAt),
    dateKey,
    purpose: r.title,
    project: r.description ?? "—",
    items,
    total,
    advance,
    balance: total - advance,
    receipt: r.receipt ?? undefined,
    receiptName: r.receiptName ?? undefined,
    status: statusMap[r.status] ?? "in-progress",
    decision:
      r.status === "approved" ? "approved" : r.status === "rejected" ? "rejected" : undefined,
    decisionReason: r.decisionNote ?? undefined,
    employeeName: r.fullname,
  };
}
