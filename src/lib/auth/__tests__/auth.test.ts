import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../password";
import { createSessionToken, verifySessionToken } from "../session";

describe("password hashing", () => {
  it("verifies matching passwords and rejects mismatches", () => {
    const hash = hashPassword("OpenThought@2026!");
    expect(verifyPassword("OpenThought@2026!", hash)).toBe(true);
    expect(verifyPassword("wrong-password", hash)).toBe(false);
    expect(verifyPassword("OpenThought@2026!", "malformed")).toBe(false);
  });
});

describe("session tokens", () => {
  it("creates and verifies signed session tokens", () => {
    const token = createSessionToken("user_123", 3600);
    const payload = verifySessionToken(token);
    expect(payload?.userId).toBe("user_123");
  });

  it("rejects tampered or expired tokens", () => {
    const token = createSessionToken("user_123", 3600);
    const tampered = `${token.slice(0, -2)}xx`;
    expect(verifySessionToken(tampered)).toBeNull();

    const expired = createSessionToken("user_123", -10);
    expect(verifySessionToken(expired)).toBeNull();
  });
});
