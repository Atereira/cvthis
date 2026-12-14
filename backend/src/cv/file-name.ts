import { PDF_STYLE } from "./config.ts";

function toFileNamePart(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter((word) => word.length > 0)
    .join("_");
}

export function cvFileName(personName: string, jobTitle: string): string {
  const parts = [toFileNamePart(personName), toFileNamePart(jobTitle)].filter((part) => part.length > 0);
  const baseName = parts.join("_").slice(0, PDF_STYLE.fileNameMaxLength);

  if (baseName.length === 0) {
    return "CV.pdf";
  }
  return `${baseName}.pdf`;
}
