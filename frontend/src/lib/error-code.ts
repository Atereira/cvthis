import { ApiError } from "./api-client.ts";

const KNOWN_CODES = [
  "UNAUTHORIZED",
  "CV_TOO_LARGE",
  "CV_NOT_PDF",
  "CV_NOT_FOUND",
  "CV_UNREADABLE",
  "CV_NO_TEXT",
  "UPLOAD_FAILED",
  "INVALID_BODY",
  "JOB_NOT_FOUND",
  "CV_MISSING",
  "TAILOR_QUOTA_REACHED",
  "AI_UNAVAILABLE",
  "TAILOR_FAILED",
] as const;

export type ErrorCode = (typeof KNOWN_CODES)[number] | "API_ERROR" | "UNKNOWN";

function isKnownCode(code: string): code is (typeof KNOWN_CODES)[number] {
  return KNOWN_CODES.some((known) => known === code);
}

export function toErrorCode(error: unknown): ErrorCode {
  if (error instanceof ApiError && isKnownCode(error.code)) {
    return error.code;
  }
  if (error instanceof ApiError) {
    return "API_ERROR";
  }
  return "UNKNOWN";
}
