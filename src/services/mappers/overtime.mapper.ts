import type { OvertimeRequest, ApiOvertime } from "@/types/overtime";

export function mapApiOvertime(r: ApiOvertime): OvertimeRequest {
  return {
    id: `OVT-${r.id}`,
    date: r.dateKey,
    startTime: r.startTime,
    endTime: r.endTime,
    durationHours: r.durationHours,
    reason: r.reason,
    attachment: r.attachment ?? undefined,
    status: (r.status as OvertimeRequest["status"]) ?? "pending",
    createdAt: new Date(r.createdAt).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    decisionReason: r.decisionNote ?? undefined,
    employeeName: r.fullname,
  };
}
