export interface ReimItem {
  desc: string;
  amount: number;
}

export interface Reimburse {
  id: string;
  userId?: number;
  date: string;
  dateKey: string;
  purpose: string;
  project: string;
  items: ReimItem[];
  total: number;
  advance: number;
  balance: number;
  receipt?: string;
  receiptName?: string;
  status: "draft" | "in-progress" | "done";
  decision?: "approved" | "rejected";
  decisionReason?: string;
  employeeName?: string;
}

export type ReimbursementAuditAction =
  | "created"
  | "updated"
  | "submitted"
  | "approved"
  | "rejected";

export interface ReimbursementAuditItem {
  id: number;
  reimbursementId: number;
  actorUserId: number | null;
  actorName: string | null;
  actorRole: string | null;
  action: ReimbursementAuditAction;
  fromStatus: string | null;
  toStatus: string | null;
  note: string | null;
  createdAt: string;
}

export interface ApiReimbursement {
  id: number;
  userId: number;
  fullname?: string;
  title: string;
  description: string | null;
  amount: number;
  advance: number;
  expenseDate: string | null;
  items: ReimItem[];
  receipt: string | null;
  receiptName: string | null;
  status: string;
  decisionNote: string | null;
  createdAt: string;
}

export interface CreateReimbursementPayload {
  title: string;
  description?: string;
  amount: number;
  advance?: number;
  expenseDate?: string;
  items?: ReimItem[];
  receipt?: string;
  receiptName?: string;
  status?: "draft" | "pending";
}
