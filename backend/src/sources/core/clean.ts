import { convert } from "html-to-text";
import { CAN_APPLY_FROM, DATE_YEARS, LIMITS } from "../config.ts";

export function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const text = convert(value, { wordwrap: false }).replace(/\s+/g, " ").trim();

  if (!text) {
    return null;
  }
  return text.slice(0, max);
}

export function cleanList(list: string[] | null | undefined, max: number): string[] {
  const cleaned: string[] = [];

  for (const item of list ?? []) {
    const text = cleanText(item, max);
    if (text !== null) {
      cleaned.push(text);
    }
  }

  return cleaned;
}

export function htmlToPlainText(html: unknown, max: number): string | null {
  if (typeof html !== "string") {
    return null;
  }

  const text = convert(html, {
    wordwrap: false,
    selectors: [
      { selector: "a", options: { ignoreHref: true } },
      { selector: "img", format: "skip" },
    ],
  })
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!text) {
    return null;
  }
  return text.slice(0, max);
}

export function safeUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:") {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function toWholeNumber(value: unknown): number | null {
  let number = value;
  if (typeof value === "string") {
    number = Number(value.replace(/[^\d.]/g, ""));
  }

  if (typeof number !== "number" || !Number.isFinite(number)) {
    return null;
  }

  const whole = Math.round(number);
  if (whole <= 0 || whole > LIMITS.salary) {
    return null;
  }
  return whole;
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

  if (!text || !/^[A-Z]{3}$/.test(text)) {
    return null;
  }
  return text;
}

function toIsoDate(date: Date): string | null {
  const year = date.getUTCFullYear();
  if (Number.isNaN(year) || year < DATE_YEARS.min || year > DATE_YEARS.max) {
    return null;
  }
  return date.toISOString();
}

export function cleanDate(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  return toIsoDate(new Date(value));
}

export function cleanUnixDate(seconds: unknown): string | null {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }
  return toIsoDate(new Date(seconds * 1000));
}

const allowedPlaces = new Set(CAN_APPLY_FROM.map((place) => place.toLowerCase()));

export function canApplyFrom(places: string[]): boolean {
  const names = places.map((place) => place.trim().toLowerCase()).filter(Boolean);

  if (names.length === 0) {
    return true;
  }
  return names.some((name) => allowedPlaces.has(name));
}

export function splitPlaces(value: string | null | undefined): string[] {
  return (value ?? "").split(",");
}
