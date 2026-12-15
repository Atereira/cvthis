import { env } from "./env.ts";
import { supabase } from "./supabase.ts";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

async function readErrorCode(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") {
      return body.error;
    }
  } catch {
    return "API_ERROR";
  }
  return "API_ERROR";
}

async function request(method: string, path: string, accessToken: string, body?: unknown): Promise<unknown> {
  const headers: Record<string, string> = { authorization: `Bearer ${accessToken}` };
  let requestBody: string | undefined;
  if (body !== undefined) {
    headers["content-type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(`${env.VITE_API_URL}${path}`, { method, headers, body: requestBody });

  if (response.status === 401) {
    await supabase.auth.signOut();
    throw new ApiError(401, "UNAUTHORIZED");
  }

  if (!response.ok) {
    const code = await readErrorCode(response);
    throw new ApiError(response.status, code);
  }

  return response.json();
}

export function apiGet(path: string, accessToken: string): Promise<unknown> {
  return request("GET", path, accessToken);
}

export function apiPost(path: string, accessToken: string, body?: unknown): Promise<unknown> {
  return request("POST", path, accessToken, body);
}

export function apiPut(path: string, accessToken: string, body: unknown): Promise<unknown> {
  return request("PUT", path, accessToken, body);
}
