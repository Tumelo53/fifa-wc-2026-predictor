import { describe, expect, it } from "vitest";
import { matchFaq, normalise, tokenise } from "../src/services/faq.service.js";

const entries = [
  {
    id: "hours",
    question: "What are your opening hours?",
    answer: "Tue–Sat.",
    keywords: ["hours", "open", "closing"],
  },
  {
    id: "location",
    question: "Where are you located?",
    answer: "42 Juta Street.",
    keywords: ["address", "location", "directions", "where are you"],
  },
];

describe("matchFaq", () => {
  it("matches on a keyword", () => {
    expect(matchFaq(entries, "what are your hours today?")?.entry.id).toBe("hours");
  });

  it("matches a multi-word keyword only as a phrase", () => {
    expect(matchFaq(entries, "where are you exactly?")?.entry.id).toBe("location");
    expect(matchFaq(entries, "where can I park")?.entry.id).not.toBe("location");
  });

  it("picks the higher-scoring entry", () => {
    expect(matchFaq(entries, "what is your address and location")?.entry.id).toBe("location");
  });

  it("returns null when nothing meaningful matches", () => {
    expect(matchFaq(entries, "do you sell coffee")).toBeNull();
    expect(matchFaq(entries, "")).toBeNull();
    expect(matchFaq([], "hours")).toBeNull();
  });

  it("ignores a single incidental shared word", () => {
    // "your" is a stop word and "are" is too, so this should not match.
    expect(matchFaq(entries, "are you there")).toBeNull();
  });

  it("normalises punctuation and case", () => {
    expect(normalise("Hello, WORLD!")).toBe("hello world");
    expect(tokenise("What are the prices?")).toEqual(["prices"]);
  });
});
