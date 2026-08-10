import type { OvertimeRequest, ApiOvertime } from "@/types/overtime";
import { apiFetch } from "@/services/api-client";
import { mapApiOvertime } from "@/services/mappers/overtime.mapper";

export async function fetchOvertime(): Promise<OvertimeRequest[]> {
  const data = await apiFetch<{ records: ApiOvertime[] }>("/api/overtime");
  return data.records.map(mapApiOvertime);
}

export async function createOvertime(payload: {
  dateKey: string;
  startTime: string;
  endTime: string;
  reason: string;
  attachment?: string;
}) {
  const data = await apiFetch<{ record: ApiOvertime }>("/api/overtime", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapApiOvertime(data.record);
}

export async function updateOvertimeDecision(
  id: number,
  status: "approved" | "rejected",
  decisionNote?: string
) {
  const data = await apiFetch<{ record: ApiOvertime }>(`/api/overtime/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, decisionNote }),
  });
  return mapApiOvertime(data.record);
}
