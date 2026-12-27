import { createHash, randomBytes } from "node:crypto";

/** Creates an unguessable raw token for invitation/reset links. */
export function createAuthToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Only the SHA-256 hash of an auth token is stored in Postgres. */
export function hashAuthToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
