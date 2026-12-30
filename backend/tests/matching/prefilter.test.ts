import { describe, expect, it } from "vitest";
import { findSkills, matchSkills, pickSuggestions } from "../../src/matching/prefilter.ts";

describe("matchSkills", () => {
  it("matches any spelling of the same skill, both ways", () => {
    expect(matchSkills(["Node.js"], "We use Node and Postgres")).toEqual(["Node.js"]);
    expect(matchSkills(["Node"], "Strong Node.js experience")).toEqual(["Node"]);
    expect(matchSkills(["node"], "NodeJS backend")).toEqual(["node"]);
  });

  it("matches whole words only", () => {
    expect(matchSkills(["Node.js"], "Manage cluster nodes")).toEqual([]);
    expect(matchSkills(["React"], "Experience with reactive systems")).toEqual([]);
  });

  it("treats the dot as a dot, not as any character", () => {
    expect(matchSkills(["Node.js"], "nodexjs")).toEqual([]);
  });

  it("ignores case", () => {
    expect(matchSkills(["TypeScript"], "TYPESCRIPT and REACT")).toEqual(["TypeScript"]);
  });

  it("falls back to the exact word for skills not in the alias list", () => {
    expect(matchSkills(["Rust"], "Backend in Rust")).toEqual(["Rust"]);
    expect(matchSkills(["Rust"], "Rusty old code")).toEqual([]);
  });

  it("returns only the user's skills that the job mentions", () => {
    const stack = ["TypeScript", "Node.js", "MongoDB", "Angular", "React"];
    const job = "Senior Full Stack: React, Node, Postgres. Mongo is a plus.";
    expect(matchSkills(stack, job)).toEqual(["Node.js", "MongoDB", "React"]);
  });
});

describe("pickSuggestions", () => {
  it("keeps only jobs that match, with what matched", () => {
    const jobs = [
      { id: 1, title: "Node.js Developer", description: "Postgres, AWS" },
      { id: 2, title: "Java Engineer", description: "Spring Boot" },
      { id: 3, title: "Frontend Engineer", description: null },
      { id: 4, title: "Full Stack", description: "<p>React and Mongo</p>" },
    ];
    expect(pickSuggestions(["Node.js", "React", "MongoDB"], jobs)).toEqual([
      { jobId: 1, matched: ["Node.js"] },
      { jobId: 4, matched: ["React", "MongoDB"] },
    ]);
  });

  it("suggests nothing when the stack is empty", () => {
    expect(pickSuggestions([], [{ id: 1, title: "Node.js Developer", description: null }])).toEqual([]);
  });
});

describe("findSkills", () => {
  it("finds known skills in a CV and leaves out the rest", () => {
    const cvText = "Built apps with TS, React.js, NodeJS and Next.js. Deployed to Amazon Web Services. Likes javanese coffee.";

    expect(findSkills(cvText)).toEqual(["JavaScript", "Node.js", "React", "Next.js", "AWS"]);
  });
});
