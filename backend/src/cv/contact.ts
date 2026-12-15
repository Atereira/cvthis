import { safeUrl } from "../sources/core/clean.ts";
import { CV_UPLOAD } from "./config.ts";
import type { CvContact } from "./types.ts";

export type SplitCv = {
  cvText: string;
  contact: CvContact;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s().-]{7,20}$/;
const LINK = /^(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i;
const LOCATION = /^[\p{L} .'-]+,\s*[\p{L} .'-]+$/u;

const LINK_LABELS: Record<string, string> = {
  "linkedin.com": "LinkedIn",
  "github.com": "GitHub",
  "gitlab.com": "GitLab",
};

function toTitleCase(text: string): string {
  if (text !== text.toUpperCase()) {
    return text;
  }

  const words = text.toLowerCase().split(" ");
  const capitalized = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  return capitalized.join(" ");
}

function toLink(part: string): { label: string; url: string } | null {
  const withoutProtocol = part.replace(/^https?:\/\//i, "");
  const url = safeUrl(`https://${withoutProtocol}`);
  if (url === null) {
    return null;
  }

  const host = new URL(url).hostname.replace(/^www\./, "");
  let label = host;
  if (LINK_LABELS[host] !== undefined) {
    label = LINK_LABELS[host];
  }

  return { label, url };
}

function countDigits(text: string): number {
  const digits = text.match(/\d/g);
  if (digits === null) {
    return 0;
  }
  return digits.length;
}

function applyContactPart(part: string, contact: CvContact): boolean {
  if (EMAIL.test(part)) {
    contact.email = part;
    return true;
  }

  if (PHONE.test(part) && countDigits(part) >= 7) {
    contact.phone = part;
    return true;
  }

  if (LINK.test(part)) {
    const link = toLink(part);
    if (link === null) {
      return false;
    }
    contact.links.push(link);
    return true;
  }

  if (LOCATION.test(part) && contact.location === undefined) {
    contact.location = part;
    return true;
  }

  return false;
}

function isContactLine(line: string, contact: CvContact): boolean {
  const parts = line
    .split("|")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  const draft: CvContact = { ...contact, links: [...contact.links] };

  for (const part of parts) {
    const applied = applyContactPart(part, draft);
    if (!applied) {
      return false;
    }
  }

  Object.assign(contact, draft);
  return true;
}

export function splitCvContact(text: string): SplitCv {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const contact: CvContact = { name: "", links: [] };
  const [firstLine, ...restLines] = lines;
  if (firstLine === undefined) {
    return { cvText: "", contact };
  }

  contact.name = toTitleCase(firstLine);

  let contactLineCount = 0;
  const headerLines = restLines.slice(0, CV_UPLOAD.headerMaxLines);
  for (const line of headerLines) {
    if (!isContactLine(line, contact)) {
      break;
    }
    contactLineCount += 1;
  }

  const bodyLines = restLines.slice(contactLineCount);
  if (contact.location !== undefined) {
    bodyLines.unshift(`Location: ${contact.location}`);
  }

  const cvText = bodyLines.join("\n").slice(0, CV_UPLOAD.textMaxLength);
  return { cvText, contact };
}
