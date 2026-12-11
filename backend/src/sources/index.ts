import { himalayas } from "./himalayas.ts";
import { jobicy } from "./jobicy.ts";
import type { JobSource } from "./core/types.ts";

export const sources: JobSource[] = [jobicy, himalayas];
