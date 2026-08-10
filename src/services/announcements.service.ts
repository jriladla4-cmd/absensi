import type { AnnouncementItem } from "@/types/announcement";
import { apiFetch } from "@/services/api-client";

export function formatAnnouncementDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function fetchAnnouncements(): Promise<AnnouncementItem[]> {
  const data = await apiFetch<{ announcements: AnnouncementItem[] }>("/api/announcements");
  return data.announcements;
}

export async function createAnnouncement(payload: {
  title: string;
  body: string;
  priority?: "normal" | "important" | "urgent";
  publish?: boolean;
}) {
  const data = await apiFetch<{ announcement: AnnouncementItem }>("/api/announcements", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.announcement;
}

export async function updateAnnouncement(
  id: number,
  payload: Partial<{
    title: string;
    body: string;
    priority: "normal" | "important" | "urgent";
    status: "draft" | "published" | "archived";
  }>
) {
  const data = await apiFetch<{ announcement: AnnouncementItem }>(`/api/announcements/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data.announcement;
}

export async function deleteAnnouncement(id: number) {
  await apiFetch(`/api/announcements/${id}`, { method: "DELETE" });
}
