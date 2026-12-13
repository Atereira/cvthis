import { env } from "./env.ts";
import { supabase } from "./supabase.ts";

export class ApiError extends Error {
  status: number;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
  }
}

export async function apiGet(path: string, accessToken: string): Promise<unknown> {
  const response = await fetch(`${env.VITE_API_URL}${path}`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });

  if (response.status === 401) {
    await supabase.auth.signOut();
    throw new ApiError(401, "UNAUTHORIZED");
  }

  if (!response.ok) {
    throw new ApiError(response.status, "API_ERROR");
  }

  return response.json();
}
