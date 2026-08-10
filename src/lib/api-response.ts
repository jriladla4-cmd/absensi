import { NextResponse } from "next/server";
import { ApiError, isApiError, mapLegacyError } from "@/lib/api-error";

export type ApiErrorBody = {
  success: false;
  error: {
    code: string;
    message: string;
  };
};

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

/** Legacy-compatible helper; prefer jsonApiError for new routes. */
export function jsonError(message: string, status = 400, code = "VALIDATION_ERROR") {
  return jsonApiError(code, message, status);
}

export function jsonApiError(code: string, message: string, status = 400) {
  const body: ApiErrorBody = {
    success: false,
    error: { code, message },
  };
  return NextResponse.json(body, { status });
}

export function handleApiError(err: unknown) {
  if (isApiError(err)) {
    return jsonApiError(err.code, err.message, err.status);
  }
  const legacy = mapLegacyError(err);
  if (legacy) {
    return jsonApiError(legacy.code, legacy.message, legacy.status);
  }
  const message = err instanceof Error ? err.message : "Terjadi kesalahan";
  // Zod validation
  if (err && typeof err === "object" && "name" in err && (err as { name: string }).name === "ZodError") {
    return jsonApiError("VALIDATION_ERROR", message, 400);
  }
  if (message.includes("tidak ditemukan") || message.includes("Tidak ditemukan")) {
    return jsonApiError("NOT_FOUND", message, 404);
  }
  if (message.includes("Tidak diizinkan") || message.includes("tidak diizinkan")) {
    return jsonApiError("FORBIDDEN", message, 403);
  }
  if (
    message.includes("sudah") ||
    message.includes("Hanya") ||
    message.includes("harus")
  ) {
    return jsonApiError("CONFLICT", message, 409);
  }
  return jsonApiError("INTERNAL_ERROR", message, 500);
}

export { ApiError };
