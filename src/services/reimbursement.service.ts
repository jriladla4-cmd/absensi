import type {
  Reimburse,
  ApiReimbursement,
  CreateReimbursementPayload,
  ReimbursementAuditItem,
} from "@/types/reimbursement";
import { apiFetch } from "@/services/api-client";
import { mapApiReimbursement } from "@/services/mappers/reimbursement.mapper";

export async function fetchReimbursements(): Promise<Reimburse[]> {
  const data = await apiFetch<{ records: ApiReimbursement[] }>("/api/reimbursement");
  return data.records.map(mapApiReimbursement);
}

export async function fetchReimbursementDetail(id: number): Promise<{
  record: Reimburse;
  audit: ReimbursementAuditItem[];
}> {
  const data = await apiFetch<{
    record: ApiReimbursement;
    audit: ReimbursementAuditItem[];
  }>(`/api/reimbursement/${id}`);
  return {
    record: mapApiReimbursement(data.record),
    audit: data.audit ?? [],
  };
}

export async function createReimbursement(payload: CreateReimbursementPayload) {
  const data = await apiFetch<{ record: ApiReimbursement }>("/api/reimbursement", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapApiReimbursement(data.record);
}

export async function updateReimbursement(
  id: number,
  payload: CreateReimbursementPayload & { submit?: boolean }
) {
  const data = await apiFetch<{ record: ApiReimbursement }>(`/api/reimbursement/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return mapApiReimbursement(data.record);
}

export async function submitReimbursementDraft(id: number) {
  const data = await apiFetch<{ record: ApiReimbursement }>(`/api/reimbursement/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ action: "submit" }),
  });
  return mapApiReimbursement(data.record);
}

export async function updateReimbursementDecision(
  id: number,
  status: "approved" | "rejected",
  decisionNote?: string
) {
  const data = await apiFetch<{ record: ApiReimbursement }>(`/api/reimbursement/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, decisionNote }),
  });
  return mapApiReimbursement(data.record);
}
