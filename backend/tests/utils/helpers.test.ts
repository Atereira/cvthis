import { DrizzleQueryError } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { errorMessage } from "../../src/utils/helpers.ts";

const query = 'update "profiles" set "cv_text" = $1 where "id" = $2';
const params = ["Maria Petrova, 0888 123 456, maria@example.com", "user-1"];

describe("errorMessage", () => {
  it("keeps the query and the error code, never the values", () => {
    const cause = Object.assign(new Error("connect failed"), { code: "ECONNREFUSED" });
    const message = errorMessage(new DrizzleQueryError(query, params, cause));

    expect(message).toBe(`Query failed (ECONNREFUSED): ${query}`);
    expect(message).not.toContain("Maria");
    expect(message).not.toContain("user-1");
  });

  it("doesn't log the database's own message, which can repeat a value", () => {
    const cause = Object.assign(new Error('invalid input: "0888 123 456"'), { code: "22P02" });
    const message = errorMessage(new DrizzleQueryError(query, params, cause));

    expect(message).toContain("22P02");
    expect(message).not.toContain("0888");
  });

  it("works when the database gives no code", () => {
    expect(errorMessage(new DrizzleQueryError(query, params))).toBe(`Query failed (UNKNOWN): ${query}`);
  });

  it("also hides the values when the error comes from another copy of Drizzle", () => {
    const error = Object.assign(new Error(`Failed query: ${query}\nparams: ${params}`), { query, params });

    expect(errorMessage(error)).toBe(`Query failed (UNKNOWN): ${query}`);
  });

  it("keeps the message of other errors", () => {
    expect(errorMessage(new Error("boom"))).toBe("boom");
    expect(errorMessage("plain text")).toBe("plain text");
  });
});
