/** Structured API errors for consistent frontend handling. */

export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "INTERNAL_ERROR"
  // Reimbursement-specific
  | "REIMBURSEMENT_NOT_FOUND"
  | "REIMBURSEMENT_NOT_DRAFT"
  | "REIMBURSEMENT_NOT_PENDING"
  | "REIMBURSEMENT_INVALID_TRANSITION"
  | "REIMBURSEMENT_AMOUNT_REQUIRED"
  | "REIMBURSEMENT_RECEIPT_TOO_LARGE";

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

/** Map legacy plain Error messages used across the app. */
export function mapLegacyError(err: unknown): ApiError | null {
  if (!(err instanceof Error)) return null;
  const msg = err.message;
  if (msg === "Unauthorized") return new ApiError("UNAUTHORIZED", msg, 401);
  if (msg === "Forbidden") return new ApiError("FORBIDDEN", msg, 403);
  return null;
}
