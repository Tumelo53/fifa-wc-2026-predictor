import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, safeEqual } from "../src/lib/crypto.js";

const KEY = randomBytes(32).toString("base64");

describe("secret encryption", () => {
  it("round-trips a token", () => {
    const token = "EAAG...long-cloud-api-token";
    expect(decryptSecret(encryptSecret(token, KEY), KEY)).toBe(token);
  });

  it("produces a different ciphertext each time", () => {
    expect(encryptSecret("same", KEY)).not.toBe(encryptSecret("same", KEY));
  });

  it("rejects a tampered ciphertext", () => {
    const encoded = encryptSecret("token", KEY);
    const raw = Buffer.from(encoded, "base64");
    raw.writeUInt8(raw.readUInt8(raw.length - 1) ^ 0xff, raw.length - 1);
    expect(() => decryptSecret(raw.toString("base64"), KEY)).toThrow();
  });

  it("rejects a key of the wrong size", () => {
    expect(() => encryptSecret("token", randomBytes(16).toString("base64"))).toThrow(
      /must be 32 bytes/,
    );
  });

  it("compares strings safely", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
