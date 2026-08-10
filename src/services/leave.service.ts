import type { LeaveRequest, ApiLeave } from "@/types/leave";
import { apiFetch } from "@/services/api-client";
import { mapApiLeave } from "@/services/mappers/leave.mapper";

export async function fetchLeaves(): Promise<LeaveRequest[]> {
  const data = await apiFetch<{ records: ApiLeave[] }>("/api/leave");
  return data.records.map(mapApiLeave);
}

export async function createLeave(payload: {
  leaveType: string;
  reason: string;
  startDate: string;
  endDate: string;
  attachment?: string;
}) {
  const data = await apiFetch<{ record: ApiLeave }>("/api/leave", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapApiLeave(data.record);
}

export async function updateLeaveDecision(
  id: number,
  status: "approved" | "rejected",
  decisionNote?: string
) {
  const data = await apiFetch<{ record: ApiLeave }>(`/api/leave/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, decisionNote }),
  });
  return mapApiLeave(data.record);
}
