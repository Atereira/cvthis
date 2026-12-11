import { canApplyFrom } from "./clean.ts";
import type { Filter } from "./types.ts";

export function postedWithinHours<Raw>(hours: number, postedAt: (raw: Raw) => number): Filter<Raw> {
  return (raw) => {
    const cutoffSeconds = Date.now() / 1000 - hours * 3600;

    if (postedAt(raw) < cutoffSeconds) {
      return { kind: "ignore", reason: "TOO_OLD" };
    }
    return null;
  };
}

export function inCategories<Raw>(
  wanted: string[],
  categoriesOf: (raw: Raw) => string[] | null | undefined,
): Filter<Raw> {
  return (raw) => {
    const categories = categoriesOf(raw) ?? [];
    const isWanted = categories.some((category) => wanted.includes(category));

    if (!isWanted) {
      return { kind: "ignore", reason: "WRONG_CATEGORY" };
    }
    return null;
  };
}

export function canApplyFromHere<Raw>(placesOf: (raw: Raw) => string[]): Filter<Raw> {
  return (raw) => {
    if (!canApplyFrom(placesOf(raw))) {
      return { kind: "ignore", reason: "CANNOT_APPLY_FROM" };
    }
    return null;
  };
}
