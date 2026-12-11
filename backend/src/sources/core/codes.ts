export const SKIP_REASONS = [
  "INVALID_SHAPE",
  "MISSING_ID",
  "MISSING_TITLE",
  "MISSING_COMPANY",
  "UNSAFE_URL",
] as const;

export const IGNORE_REASONS = ["TOO_OLD", "WRONG_CATEGORY", "CANNOT_APPLY_FROM"] as const;

export const STOP_REASONS = ["PAGE_CAP_REACHED", "PAGE_FAILED"] as const;
