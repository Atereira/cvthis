import { createRemoteJWKSet, errors, jwtVerify, type JWTPayload } from "jose";
import { env } from "../../env.ts";
import { ApiError, type ApiEvent } from "./with-errors.ts";

const issuer = `${env.SUPABASE_URL}/auth/v1`;
const publicKeys = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));

function readBearerToken(event: ApiEvent): string {
  const header = event.headers.authorization;

  if (header === undefined || !header.startsWith("Bearer ")) {
    throw new ApiError(401, "UNAUTHORIZED");
  }

  return header.slice("Bearer ".length);
}

export async function getUserId(event: ApiEvent): Promise<string> {
  const token = readBearerToken(event);
  let payload: JWTPayload;

  try {
    const verified = await jwtVerify(token, publicKeys, { issuer, audience: "authenticated" });
    payload = verified.payload;
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      throw new ApiError(401, "UNAUTHORIZED");
    }
    throw error;
  }

  if (typeof payload.sub !== "string") {
    throw new ApiError(401, "UNAUTHORIZED");
  }

  return payload.sub;
}
