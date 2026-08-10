import { ApiError } from "@/lib/api-error";

/** DB statuses for reimbursement */
export type ReimDbStatus = "draft" | "pending" | "approved" | "rejected";

export type ReimAuditAction =
  | "created"
  | "updated"
  | "submitted"
  | "approved"
  | "rejected";

/**
 * Explicit state transition rules.
 *
 * Current | Action    | Next     | Employee | Admin*
 * draft   | Edit      | draft    | ✅       | ❌ (own draft only as owner)
 * draft   | Submit    | pending  | ✅       | ❌ (own only)
 * pending | Approve   | approved | ❌       | ✅
 * pending | Reject    | rejected | ❌       | ✅
 * approved/rejected | Edit/Submit/Approve/Reject | — | ❌ | ❌
 *
 * *Admin acts as owner when editing/submitting their own draft.
 */
export const REIMBURSEMENT_TRANSITIONS: Record<
  ReimDbStatus,
  Partial<Record<"edit" | "submit" | "approve" | "reject", ReimDbStatus>>
> = {
  draft: {
    edit: "draft",
    submit: "pending",
  },
  pending: {
    approve: "approved",
    reject: "rejected",
  },
  approved: {},
  rejected: {},
};

export function assertReimbursementTransition(
  current: string,
  action: "edit" | "submit" | "approve" | "reject"
): ReimDbStatus {
  const status = current as ReimDbStatus;
  const next = REIMBURSEMENT_TRANSITIONS[status]?.[action];
  if (!next) {
    if (action === "edit") {
      throw new ApiError(
        "REIMBURSEMENT_NOT_DRAFT",
        "Hanya draft yang dapat diubah",
        409
      );
    }
    if (action === "submit") {
      throw new ApiError(
        "REIMBURSEMENT_INVALID_TRANSITION",
        "Pengajuan sudah dikirim atau tidak dapat di-submit",
        409
      );
    }
    if (action === "approve" || action === "reject") {
      throw new ApiError(
        "REIMBURSEMENT_NOT_PENDING",
        "Reimbursement hanya dapat diproses ketika berstatus pending",
        409
      );
    }
    throw new ApiError(
      "REIMBURSEMENT_INVALID_TRANSITION",
      `Transisi tidak diizinkan: ${current} → ${action}`,
      409
    );
  }
  return next;
}

/** Soft limit for base64 receipt payload (~4MB binary ≈ ~5.5MB string). */
export const REIMBURSEMENT_RECEIPT_MAX_CHARS = 5_500_000;

export function assertReceiptSize(receipt?: string | null) {
  if (receipt && receipt.length > REIMBURSEMENT_RECEIPT_MAX_CHARS) {
    throw new ApiError(
      "REIMBURSEMENT_RECEIPT_TOO_LARGE",
      "Ukuran receipt terlalu besar (maksimal sekitar 4 MB)",
      413
    );
  }
}
