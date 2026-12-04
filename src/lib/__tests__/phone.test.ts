import { describe, expect, it } from "vitest";
import { generateGroupInviteCode, normalizePhoneNumber } from "@/lib/phone";

describe("phone normalization helpers", () => {
  it("normalizes Bangladeshi local and international phone formats consistently", () => {
    expect(normalizePhoneNumber("01711-223344")).toBe("+8801711223344");
    expect(normalizePhoneNumber("01711 223 344")).toBe("+8801711223344");
    expect(normalizePhoneNumber("8801711223344")).toBe("+8801711223344");
    expect(normalizePhoneNumber("+880 1711-223344")).toBe("+8801711223344");
  });

  it("supports international E.164 numbers and rejects invalid values", () => {
    expect(normalizePhoneNumber("+1 (415) 555-2671")).toBe("+14155552671");
    expect(normalizePhoneNumber("")).toBeNull();
    expect(normalizePhoneNumber("reader@openthought.com")).toBeNull();
    expect(normalizePhoneNumber("123")).toBeNull();
  });

  it("generates formatted group invite codes", () => {
    const code = generateGroupInviteCode();
    expect(code).toMatch(/^OT-[A-Z0-9]{6}$/);
  });
});
