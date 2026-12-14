import { describe, expect, it } from "vitest";
import { cvFileName } from "../../src/cv/file-name.ts";

describe("cvFileName", () => {
  it("joins the name and the job title with underscores", () => {
    expect(cvFileName("Kristiyan Vasilev", "Fullstack Software Engineer")).toBe(
      "Kristiyan_Vasilev_Fullstack_Software_Engineer.pdf",
    );
  });

  it("removes symbols and accents", () => {
    expect(cvFileName("José Núñez", "Senior Engineer (Core Team) / Remote")).toBe(
      "Jose_Nunez_Senior_Engineer_Core_Team_Remote.pdf",
    );
  });

  it("falls back to CV.pdf when nothing usable is left", () => {
    expect(cvFileName("—", "***")).toBe("CV.pdf");
  });
});
