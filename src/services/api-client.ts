import type { PublicUser } from "@/types/user";

const TOKEN_KEY = "payrollin_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiClientError extends Error {
  readonly code?: string;
  readonly status: number;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

function parseErrorPayload(data: unknown): { message: string; code?: string } {
  if (!data || typeof data !== "object") {
    return { message: "Permintaan gagal" };
  }
  const body = data as {
    error?: string | { code?: string; message?: string };
    message?: string;
  };
  if (typeof body.error === "string") {
    return { message: body.error };
  }
  if (body.error && typeof body.error === "object") {
    return {
      message: body.error.message ?? "Permintaan gagal",
      code: body.error.code,
    };
  }
  if (typeof body.message === "string") {
    return { message: body.message };
  }
  return { message: "Permintaan gagal" };
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(path, { ...options, headers, cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const { message, code } = parseErrorPayload(data);
    throw new ApiClientError(message, res.status, code);
  }
  return data as T;
}

export async function loginApi(email: string, password: string) {
  const data = await apiFetch<{ token: string; user: PublicUser }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setToken(data.token);
  return data.user;
}

export async function fetchProfile() {
  const data = await apiFetch<{ user: PublicUser }>("/api/profile");
  return data.user;
}

export async function logoutApi() {
  try {
    await apiFetch("/api/auth/logout", { method: "POST" });
  } finally {
    clearToken();
  }
}
