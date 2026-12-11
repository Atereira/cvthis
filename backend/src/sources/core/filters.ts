import { canApplyFrom } from "./clean.ts";
import type { Filter } from "./types.ts";

export const postedWithinHours =
  <Raw>(hours: number, postedAt: (raw: Raw) => number): Filter<Raw> =>
  (raw) =>
    postedAt(raw) < Date.now() / 1000 - hours * 3600 ? { kind: "ignore", reason: "TOO_OLD" } : null;

export const inCategories =
  <Raw>(wanted: string[], categoriesOf: (raw: Raw) => string[] | null | undefined): Filter<Raw> =>
  (raw) =>
    (categoriesOf(raw) ?? []).some((c) => wanted.includes(c)) ? null : { kind: "ignore", reason: "WRONG_CATEGORY" };

export const canApplyFromHere =
  <Raw>(placesOf: (raw: Raw) => string[]): Filter<Raw> =>
  (raw) =>
    canApplyFrom(placesOf(raw)) ? null : { kind: "ignore", reason: "CANNOT_APPLY_FROM" };
