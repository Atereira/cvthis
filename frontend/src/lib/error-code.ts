import { ApiError } from "./api-client.ts";

export type ErrorCode = "UNAUTHORIZED" | "API_ERROR" | "UNKNOWN";

export function toErrorCode(error: unknown): ErrorCode {
  if (error instanceof ApiError && error.status === 401) {
    return "UNAUTHORIZED";
  }
  if (error instanceof ApiError) {
    return "API_ERROR";
  }
  return "UNKNOWN";
}
