/**
 * Bootstraps the first super admin. Never exposed as a public setup page.
 *
 * Usage:
 *   BOOTSTRAP_SUPER_ADMIN_EMAIL="you@example.com" \
 *   BOOTSTRAP_SUPER_ADMIN_PASSWORD="a-long-password-123" \
 *   npm run auth:bootstrap-super-admin
 *
 * Optional: BOOTSTRAP_SUPER_ADMIN_NAME, or pass email/password/name as
 * positional arguments:
 *   npm run auth:bootstrap-super-admin -- you@example.com password123 name
 */
import { PrismaClient } from "@prisma/client";

import {
  hashPassword,
  isValidEmail,
  normalizeEmail,
  validatePassword,
} from "../src/lib/auth/passwords";

const prisma = new PrismaClient();

async function main() {
  const email = normalizeEmail(
    process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL ?? process.argv[2] ?? "",
  );
  const password =
    process.env.BOOTSTRAP_SUPER_ADMIN_PASSWORD ?? process.argv[3] ?? "";
  const name = (
    process.env.BOOTSTRAP_SUPER_ADMIN_NAME ??
    process.argv[4] ??
    "Super admin"
  ).trim() || "Super admin";

  if (!email || !isValidEmail(email)) {
    console.error(
      "Set BOOTSTRAP_SUPER_ADMIN_EMAIL (or pass the email as the first argument).",
    );
    process.exitCode = 1;
    return;
  }

  const passwordCheck = validatePassword(password);
  if (!passwordCheck.ok) {
    console.error(passwordCheck.message);
    process.exitCode = 1;
    return;
  }

  const passwordHash = await hashPassword(password);
  const now = new Date();

  const user = await prisma.user.upsert({
    where: { email },
    create: {
      name,
      email,
      passwordHash,
      role: "super_admin",
      status: "active",
      emailVerified: now,
    },
    update: {
      name,
      passwordHash,
      role: "super_admin",
      status: "active",
      emailVerified: now,
      sessionVersion: { increment: 1 },
    },
  });

  // Super admins have wildcard access; vertical rows are not needed.
  await prisma.plannerVerticalAccess.deleteMany({
    where: { userId: user.id },
  });

  console.log(`Super admin ready: ${user.email}`);
}

main()
  .catch((error) => {
    console.error("Failed to bootstrap super admin:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
