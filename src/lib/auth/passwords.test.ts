import { describe, expect, it } from "vitest";

import {
  hashPassword,
  isValidEmail,
  normalizeEmail,
  validatePassword,
  verifyPassword,
} from "@/lib/auth/passwords";

describe("password policy", () => {
  it("requires length, a letter and a number", () => {
    expect(validatePassword("")).toEqual({
      ok: false,
      message: "Use at least 12 characters for your password.",
    });
    expect(validatePassword("short1")).toEqual({
      ok: false,
      message: "Use at least 12 characters for your password.",
    });
    expect(validatePassword("alllettersonly")).toEqual({
      ok: false,
      message: "Include at least one letter and one number in your password.",
    });
    expect(validatePassword("123456789012")).toEqual({
      ok: false,
      message: "Include at least one letter and one number in your password.",
    });
    expect(validatePassword(`a1${"x".repeat(200)}`)).toEqual({
      ok: false,
      message: "Keep your password under 200 characters.",
    });
    expect(validatePassword("correct-horse-1")).toEqual({ ok: true });
  });

  it("hashes and verifies passwords", async () => {
    const hash = await hashPassword("correct-horse-1");
    expect(hash).not.toBe("correct-horse-1");
    expect(await verifyPassword("correct-horse-1", hash)).toBe(true);
    expect(await verifyPassword("wrong-password-1", hash)).toBe(false);
    expect(await verifyPassword("anything", "not-a-bcrypt-hash")).toBe(false);
  });

  it("normalises and validates email addresses", () => {
    expect(normalizeEmail("  Person@Example.COM ")).toBe("person@example.com");
    expect(isValidEmail("person@example.com")).toBe(true);
    expect(isValidEmail("not-an-email")).toBe(false);
    expect(isValidEmail("person@example")).toBe(false);
    expect(isValidEmail(`${"a".repeat(245)}@example.com`)).toBe(false);
  });
});
