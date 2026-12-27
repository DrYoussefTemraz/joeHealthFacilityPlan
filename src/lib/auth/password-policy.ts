/**
 * Shared password-policy constants and pure client-safe checks.
 *
 * This module must stay free of `server-only` imports and bcrypt so client
 * forms can render live password requirements from the same rules the server
 * validates.
 */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 200;

export type PasswordEvaluation = {
  /** True when the length is between the minimum and maximum inclusive. */
  length: boolean;
  /** At least one ASCII letter. */
  letter: boolean;
  /** At least one digit. */
  number: boolean;
  /** True when every policy requirement is satisfied. */
  valid: boolean;
  /** Number of satisfied requirement groups (out of 3). */
  metCount: number;
};

export function evaluatePassword(password: string): PasswordEvaluation {
  const length =
    password.length >= PASSWORD_MIN_LENGTH &&
    password.length <= PASSWORD_MAX_LENGTH;
  const letter = /[A-Za-z]/.test(password);
  const number = /[0-9]/.test(password);
  const metCount = [length, letter, number].filter(Boolean).length;

  return {
    length,
    letter,
    number,
    valid: length && letter && number,
    metCount,
  };
}
