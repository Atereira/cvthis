import { eq } from "drizzle-orm";
import { z } from "zod";
import { CV_UPLOAD } from "../cv/config.ts";
import { splitCvContact } from "../cv/contact.ts";
import { isPdf, readPdfText } from "../cv/read-pdf.ts";
import { cvContactSchema } from "../cv/types.ts";
import { db } from "../db/client.ts";
import { profiles } from "../db/schema.ts";
import { createUploadForm, readFile } from "../storage/s3.ts";
import { errorMessage, log } from "../utils/helpers.ts";
import { getUserId } from "./core/auth.ts";
import { ApiError, json, withErrors } from "./core/with-errors.ts";

const saveCvSchema = z.object({
  cvText: z.string().trim().min(CV_UPLOAD.textMinLength).max(CV_UPLOAD.textMaxLength),
  contact: cvContactSchema,
});

function cvKey(userId: string): string {
  return `${userId}/cv.pdf`;
}

function parseJsonBody(body: string | undefined): unknown {
  try {
    return JSON.parse(body ?? "");
  } catch {
    throw new ApiError(400, "INVALID_BODY");
  }
}

export const createCvUploadForm = withErrors(async (event) => {
  const userId = await getUserId(event);

  const upload = await createUploadForm(cvKey(userId), CV_UPLOAD.contentType, CV_UPLOAD.maxBytes);

  return json(200, { upload, maxBytes: CV_UPLOAD.maxBytes });
});

export const parseCv = withErrors(async (event) => {
  const userId = await getUserId(event);

  const file = await readFile(cvKey(userId));
  if (file === null) {
    throw new ApiError(404, "CV_NOT_FOUND");
  }

  if (file.sizeBytes > CV_UPLOAD.maxBytes) {
    log("warn", "cv_too_large", { sizeBytes: file.sizeBytes });
    throw new ApiError(413, "CV_TOO_LARGE");
  }

  if (!isPdf(file.bytes)) {
    throw new ApiError(400, "CV_NOT_PDF");
  }

  let text: string;
  try {
    text = await readPdfText(file.bytes);
  } catch (error) {
    log("warn", "cv_unreadable", { detail: errorMessage(error) });
    throw new ApiError(422, "CV_UNREADABLE");
  }

  const split = splitCvContact(text);
  if (split.cvText.length < CV_UPLOAD.textMinLength) {
    throw new ApiError(422, "CV_NO_TEXT");
  }

  return json(200, split);
});

export const saveCv = withErrors(async (event) => {
  const userId = await getUserId(event);

  const body = parseJsonBody(event.body);
  const parsed = saveCvSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, "INVALID_BODY");
  }

  await db
    .update(profiles)
    .set({
      cvText: parsed.data.cvText,
      cvContact: parsed.data.contact,
      cvPdfPath: cvKey(userId),
    })
    .where(eq(profiles.id, userId));

  return json(200, { saved: true });
});
