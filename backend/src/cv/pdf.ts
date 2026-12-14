import PDFDocument from "pdfkit";
import type { TailoredCv, TailoredExperience, TailoredSection } from "../ai/types.ts";
import { PDF_STYLE } from "./config.ts";
import type { CvContact } from "./types.ts";

type Pdf = PDFKit.PDFDocument;

function contactLine(contact: CvContact): string {
  const parts: string[] = [];
  if (contact.location !== undefined) {
    parts.push(contact.location);
  }
  if (contact.email !== undefined) {
    parts.push(contact.email);
  }
  if (contact.phone !== undefined) {
    parts.push(contact.phone);
  }
  for (const link of contact.links) {
    parts.push(link.url.replace(/^https:\/\//, ""));
  }
  return parts.join("  |  ");
}

function writeHeader(pdf: Pdf, cv: TailoredCv, contact: CvContact) {
  pdf.font(PDF_STYLE.fonts.bold).fontSize(PDF_STYLE.sizes.name).fillColor(PDF_STYLE.colors.text);
  pdf.text(contact.name);

  pdf.font(PDF_STYLE.fonts.regular).fontSize(PDF_STYLE.sizes.small).fillColor(PDF_STYLE.colors.muted);
  pdf.text(contactLine(contact));

  pdf.moveDown(0.5);
  pdf.font(PDF_STYLE.fonts.bold).fontSize(PDF_STYLE.sizes.headline).fillColor(PDF_STYLE.colors.text);
  pdf.text(cv.headline);
}

function writeHeading(pdf: Pdf, title: string) {
  pdf.moveDown(0.8);
  pdf.font(PDF_STYLE.fonts.bold).fontSize(PDF_STYLE.sizes.heading).fillColor(PDF_STYLE.colors.text);
  pdf.text(title.toUpperCase());

  const lineY = pdf.y + 1;
  pdf
    .moveTo(PDF_STYLE.margin, lineY)
    .lineTo(pdf.page.width - PDF_STYLE.margin, lineY)
    .strokeColor(PDF_STYLE.colors.rule)
    .lineWidth(0.5)
    .stroke();
  pdf.moveDown(0.4);
}

function writeBody(pdf: Pdf, text: string) {
  pdf.font(PDF_STYLE.fonts.regular).fontSize(PDF_STYLE.sizes.body).fillColor(PDF_STYLE.colors.text);
  pdf.text(text);
}

function withoutLeadingBullets(text: string): string {
  return text.replace(/^[\s•\-*]+/, "");
}

function writeBullet(pdf: Pdf, text: string) {
  const bulletX = PDF_STYLE.margin + PDF_STYLE.bulletIndent;
  const textX = bulletX + PDF_STYLE.bulletIndent;
  const textWidth = pdf.page.width - PDF_STYLE.margin - textX;
  const lineY = pdf.y;

  pdf.font(PDF_STYLE.fonts.regular).fontSize(PDF_STYLE.sizes.body).fillColor(PDF_STYLE.colors.text);
  pdf.text("•", bulletX, lineY);
  pdf.text(withoutLeadingBullets(text), textX, lineY, { width: textWidth });
  pdf.x = PDF_STYLE.margin;
}

function writeSkillLine(pdf: Pdf, line: string) {
  const colonIndex = line.indexOf(":");
  if (colonIndex === -1) {
    writeBody(pdf, line);
    return;
  }

  const label = line.slice(0, colonIndex + 1);
  const skills = line.slice(colonIndex + 1).trim();
  pdf.font(PDF_STYLE.fonts.bold).fontSize(PDF_STYLE.sizes.body).fillColor(PDF_STYLE.colors.text);
  pdf.text(`${label} `, { continued: true });
  pdf.font(PDF_STYLE.fonts.regular);
  pdf.text(skills);
}

function writeExperience(pdf: Pdf, entry: TailoredExperience) {
  pdf.moveDown(0.4);
  pdf.font(PDF_STYLE.fonts.bold).fontSize(PDF_STYLE.sizes.body).fillColor(PDF_STYLE.colors.text);
  pdf.text(`${entry.role}, ${entry.company}`);

  pdf.font(PDF_STYLE.fonts.regular).fontSize(PDF_STYLE.sizes.small).fillColor(PDF_STYLE.colors.muted);
  pdf.text(entry.period);

  for (const bullet of entry.bullets) {
    writeBullet(pdf, bullet);
  }
}

function writeSection(pdf: Pdf, section: TailoredSection) {
  writeHeading(pdf, section.title);

  if (section.type === "experience") {
    for (const entry of section.entries) {
      writeExperience(pdf, entry);
    }
    return;
  }

  if (section.type === "skills") {
    for (const line of section.items) {
      writeSkillLine(pdf, line);
    }
    return;
  }

  if (section.type === "summary") {
    for (const paragraph of section.items) {
      writeBody(pdf, paragraph);
    }
    return;
  }

  for (const item of section.items) {
    writeBullet(pdf, item);
  }
}

export function buildCvPdf(cv: TailoredCv, contact: CvContact): Promise<Uint8Array> {
  const pdf = new PDFDocument({
    size: PDF_STYLE.pageSize,
    margin: PDF_STYLE.margin,
    info: { Title: `${contact.name} CV`, Author: contact.name },
  });

  const chunks: Buffer[] = [];
  const finished = new Promise<Uint8Array>((resolve, reject) => {
    pdf.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });
    pdf.on("end", () => {
      resolve(new Uint8Array(Buffer.concat(chunks)));
    });
    pdf.on("error", reject);
  });

  writeHeader(pdf, cv, contact);
  for (const section of cv.sections) {
    writeSection(pdf, section);
  }
  pdf.end();

  return finished;
}
