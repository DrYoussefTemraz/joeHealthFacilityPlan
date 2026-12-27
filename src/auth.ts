import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

import { applyPendingInvitationToUser } from "@/lib/auth/invitations";
import {
  isValidEmail,
  normalizeEmail,
  verifyPassword,
} from "@/lib/auth/passwords";
import { prisma } from "@/lib/db";

const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  // Credentials providers require JWT sessions. `getViewer()` re-reads the
  // user from Postgres on every request, so role/status/vertical changes and
  // sessionVersion bumps take effect immediately anyway.
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    ...(googleEnabled
      ? [
          Google({
            clientId: process.env.AUTH_GOOGLE_ID,
            clientSecret: process.env.AUTH_GOOGLE_SECRET,
            // Linking by email is guarded in the signIn callback below: the
            // Google profile must carry `email_verified: true`, and an existing
            // unverified password account is not auto-linked.
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),
    Credentials({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email =
          typeof credentials?.email === "string"
            ? normalizeEmail(credentials.email)
            : "";
        const password =
          typeof credentials?.password === "string"
            ? credentials.password
            : "";

        if (!email || !password || !isValidEmail(email)) {
          return null;
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) {
          return null;
        }

        const valid = await verifyPassword(password, user.passwordHash);
        if (!valid) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ account, profile, user }) {
      // Credentials login is verified in authorize() above.
      if (!account || account.provider === "credentials") {
        return true;
      }

      // Only verified OAuth emails may sign in or link to an existing account.
      const verified = (profile as { email_verified?: unknown } | undefined)
        ?.email_verified;
      if (verified !== true) {
        return false;
      }

      const email = normalizeEmail(
        typeof user?.email === "string" ? user.email : "",
      );
      if (!email) {
        return false;
      }

      const existing = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          passwordHash: true,
          emailVerified: true,
          accounts: {
            where: { provider: account.provider },
            select: { id: true },
            take: 1,
          },
        },
      });
      // Do not auto-link a fresh OAuth identity to an unverified password
      // signup that could have been created by someone else. An account that
      // is already linked to this provider may always sign in again.
      if (
        existing?.passwordHash &&
        !existing.emailVerified &&
        existing.accounts.length === 0
      ) {
        return false;
      }

      return true;
    },
    async jwt({ token, user, account }) {
      if (user?.id) {
        token.sub = user.id;
        try {
          // OAuth sign-in callback runs before Auth.js creates new users, so
          // apply a matching pending invitation here once the user row exists.
          if (user.email) {
            await applyPendingInvitationToUser(user.id, user.email);
          }
          // The signIn callback above only accepts verified OAuth emails, so
          // mark a freshly created OAuth account's email as verified.
          if (
            account &&
            account.provider !== "credentials" &&
            user.email
          ) {
            await prisma.user.updateMany({
              where: { id: user.id, emailVerified: null },
              data: { emailVerified: new Date() },
            });
          }
          const row = await prisma.user.findUnique({
            where: { id: user.id },
            select: { sessionVersion: true },
          });
          token.sessionVersion = row?.sessionVersion ?? 0;
        } catch (error) {
          console.error("Failed to hydrate session token:", error);
          token.sessionVersion = 0;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.sessionVersion =
          typeof token.sessionVersion === "number"
            ? token.sessionVersion
            : 0;
      }
      return session;
    },
  },
});
