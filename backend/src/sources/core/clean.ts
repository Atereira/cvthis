import { convert } from "html-to-text";
import { CAN_APPLY_FROM, LIMITS } from "../config.ts";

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

export function cleanUnixDate(seconds: unknown): string | null {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) return null;
  return new Date(seconds * 1000).toISOString();
}

const allowedPlaces = new Set(CAN_APPLY_FROM.map((p) => p.toLowerCase()));

export function canApplyFrom(places: string[]): boolean {
  const names = places.map((p) => p.trim().toLowerCase()).filter(Boolean);
  if (names.length === 0) return true;
  return names.some((name) => allowedPlaces.has(name));
}

export const splitPlaces = (value: string | null | undefined) => (value ?? "").split(",");
