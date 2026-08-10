import type { LeaveRequest, LeaveType, ApiLeave } from "@/types/leave";

const LEAVE_TYPE_MAP: Record<string, LeaveType> = {
  izin: "Izin",
  sakit: "Sakit",
  cuti: "Cuti",
  wfh: "WFH",
  dinas: "Dinas",
};

function calcDays(start: string, end: string) {
  if (!start || !end) return 1;
  const s = new Date(start);
  const e = new Date(end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 1;
  return Math.max(1, Math.round((e.getTime() - s.getTime()) / 86400000) + 1);
}

export function mapApiLeave(r: ApiLeave): LeaveRequest {
  const typeKey = r.leaveType.toLowerCase();
  return {
    id: `REQ-${r.id}`,
    type: LEAVE_TYPE_MAP[typeKey] ?? "Izin",
    startDate: r.startDate,
    endDate: r.endDate,
    duration: calcDays(r.startDate, r.endDate),
    reason: r.reason,
    attachment: r.attachment ?? undefined,
    status: (r.status as LeaveRequest["status"]) ?? "pending",
    createdAt: new Date(r.createdAt).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    decisionReason: r.decisionNote ?? undefined,
    employeeName: r.fullname,
  };
}
