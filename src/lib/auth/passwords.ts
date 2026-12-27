import bcrypt from "bcryptjs";

import {
  evaluatePassword,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "./password-policy";

export { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH };
const BCRYPT_ROUNDS = 12;

export type PasswordValidation =
  | { ok: true }
  | { ok: false; message: string };

/** Shared password policy for signup, invitations, reset and bootstrap. */
export function validatePassword(password: string): PasswordValidation {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      message: `Use at least ${PASSWORD_MIN_LENGTH} characters for your password.`,
    };
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return {
      ok: false,
      message: `Keep your password under ${PASSWORD_MAX_LENGTH} characters.`,
    };
  }
  const evaluation = evaluatePassword(password);
  if (!evaluation.letter || !evaluation.number) {
    return {
      ok: false,
      message: "Include at least one letter and one number in your password.",
    };
  }
  return { ok: true };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}
