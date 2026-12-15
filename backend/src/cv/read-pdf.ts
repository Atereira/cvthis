import { extractText } from "unpdf";
import { CV_UPLOAD } from "./config.ts";

export function isPdf(bytes: Uint8Array): boolean {
  const start = new TextDecoder().decode(bytes.slice(0, CV_UPLOAD.pdfMagicBytes.length));
  return start === CV_UPLOAD.pdfMagicBytes;
}

export async function readPdfText(bytes: Uint8Array): Promise<string> {
  const copyForParser = bytes.slice();
  const extracted = await extractText(copyForParser, { mergePages: true });
  return extracted.text;
}
