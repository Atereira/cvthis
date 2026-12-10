import { convert } from "html-to-text";

export const LIMITS = {
  title: 300,
  company: 200,
  location: 300,
  description: 20_000,
  excerpt: 1_000,
  short: 50,
  salary: 10_000_000,
};

export function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = convert(value, { wordwrap: false }).replace(/\s+/g, " ").trim();
  return text ? text.slice(0, max) : null;
}

export function htmlToPlainText(html: unknown, max: number): string | null {
  if (typeof html !== "string") return null;
  const text = convert(html, {
    wordwrap: false,
    selectors: [
      { selector: "a", options: { ignoreHref: true } },
      { selector: "img", format: "skip" },
    ],
  })
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text ? text.slice(0, max) : null;
}

export function safeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function toWholeNumber(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value.replace(/[^\d.]/g, "")) : value;
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  const whole = Math.round(n);
  return whole > 0 && whole <= LIMITS.salary ? whole : null;
}

export function cleanSalary(min: unknown, max: unknown) {
  const salaryMin = toWholeNumber(min);
  const salaryMax = toWholeNumber(max);
  if (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax) {
    return { salaryMin: null, salaryMax: null };
  }
  return { salaryMin, salaryMax };
}

export function cleanCurrency(value: unknown): string | null {
  const text = cleanText(value, LIMITS.short)?.toUpperCase();
  return text && /^[A-Z]{3}$/.test(text) ? text : null;
}

export function cleanDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export async function fetchJson(url: string, timeoutMs = 15_000): Promise<unknown> {
  const res = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`${url} answered ${res.status} ${res.statusText}`);
  return res.json();
}
