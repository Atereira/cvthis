import { describe, expect, it } from "vitest";
import PDFDocument from "pdfkit";
import { isPdf, readPdfText } from "../../src/cv/read-pdf.ts";

function toBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

describe("isPdf", () => {
  it("accepts a file that starts with the PDF signature", () => {
    expect(isPdf(toBytes("%PDF-1.7\n..."))).toBe(true);
  });

  it("rejects a renamed file, whatever its name says", () => {
    expect(isPdf(toBytes("MZ\x90\x00 this is an exe"))).toBe(false);
    expect(isPdf(toBytes("PK\x03\x04 this is a zip"))).toBe(false);
  });

  it("rejects an empty file", () => {
    expect(isPdf(new Uint8Array())).toBe(false);
  });
});

describe("readPdfText", () => {
  it("leaves the original bytes usable after reading", async () => {
    const document = new PDFDocument();
    const chunks: Buffer[] = [];
    document.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });
    const finished = new Promise<void>((resolve) => {
      document.on("end", () => {
        resolve();
      });
    });
    document.text("Ivan Petrov");
    document.end();
    await finished;
    const bytes = new Uint8Array(Buffer.concat(chunks));

    const text = await readPdfText(bytes);

    expect(text).toContain("Ivan Petrov");
    expect(isPdf(bytes)).toBe(true);
  });
});
