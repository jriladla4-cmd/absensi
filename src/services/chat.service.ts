import { apiFetch } from "@/services/api-client";

export type ChatAuthor = {
  id: number;
  fullname: string;
  employeeId: string;
  profilePhoto: string | null;
};

export type ChatMessage = {
  id: number;
  body: string;
  createdAt: string;
  time: string;
  author: ChatAuthor;
};

export type ChatRoom = {
  id: number;
  name: string;
  slug: string;
  memberCount: number;
};

export type ChatMember = {
  id: number;
  fullname: string;
  employeeId: string;
  role: "admin" | "employee";
  profilePhoto: string | null;
  department: string | null;
  position: string | null;
};

export async function fetchChatRoom(): Promise<ChatRoom | null> {
  const data = await apiFetch<{ room: ChatRoom | null }>("/api/chat/room");
  return data.room;
}

export async function fetchChatMessages(opts?: { after?: number; limit?: number }) {
  const params = new URLSearchParams();
  if (opts?.after) params.set("after", String(opts.after));
  if (opts?.limit) params.set("limit", String(opts.limit));
  const qs = params.toString();
  const data = await apiFetch<{ room: ChatRoom; messages: ChatMessage[] }>(
    `/api/chat/messages${qs ? `?${qs}` : ""}`
  );
  return data;
}

export async function sendChatMessage(body: string): Promise<ChatMessage> {
  const data = await apiFetch<{ message: ChatMessage }>("/api/chat/messages", {
    method: "POST",
    body: JSON.stringify({ body }),
  });
  return data.message;
}

export async function markChatRead(): Promise<void> {
  await apiFetch("/api/chat/read", { method: "PATCH" });
}

export async function fetchChatMembers(): Promise<{ room: ChatRoom | null; members: ChatMember[] }> {
  const data = await apiFetch<{ room: ChatRoom | null; members: ChatMember[] }>("/api/chat/members");
  return data;
}
