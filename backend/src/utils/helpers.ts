export async function fetchJson(url: string, timeoutMs: number): Promise<unknown> {
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new Error(`${url} answered ${response.status} ${response.statusText}`);
  }

  return response.json();
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function databaseErrorCode(error: Error): string {
  const cause = error.cause;
  if (cause instanceof Error && "code" in cause) {
    return String(cause.code);
  }
  return "UNKNOWN";
}

export function errorMessage(error: unknown): string {
  // A failed query's message includes its values (CV text, phone, email).
  // Checked by shape: instanceof misses errors from a second copy of the library.
  if (error instanceof Error && "query" in error && "params" in error) {
    return `Query failed (${databaseErrorCode(error)}): ${error.query}`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

type LogLevel = "info" | "warn" | "error";

export function log(level: LogLevel, event: string, data: Record<string, unknown> = {}) {
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...data });

  if (level === "error") {
    console.error(line);
  } else {
    console.log(line);
  }
}

export function buildUrl(baseUrl: string, params: Record<string, string | number | undefined>): string {
  const url = new URL(baseUrl);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

export function startOfTodayUtc(): Date {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return today;
}
