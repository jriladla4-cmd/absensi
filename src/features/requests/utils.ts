import type { LeaveRequest } from "@/types/leave";
import type { RequestKind } from "./types";

export function calcRequestDuration(start: string, end: string): number {
  if (!start || !end) return 1;
  return Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1);
}

export function filterRequestsByKind(
  list: LeaveRequest[],
  kind: RequestKind,
  statusFilter: "all" | "draft" | "pending" | "approved" | "rejected"
): LeaveRequest[] {
  return list.filter((r) => {
    const typeOk = r.type === kind;
    const statusOk = statusFilter === "all" || r.status === statusFilter;
    return typeOk && statusOk;
  });
}

export function countApprovedDays(list: LeaveRequest[], kind: RequestKind): number {
  return list
    .filter((l) => l.type === kind && l.status === "approved")
    .reduce((s, l) => s + l.duration, 0);
}
