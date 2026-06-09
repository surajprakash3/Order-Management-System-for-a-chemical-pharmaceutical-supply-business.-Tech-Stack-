import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";

export const { auth, signIn, signOut, handlers } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsedCredentials = z
          .object({
            email: z.string().email(),
            password: z.string().min(6),
          })
          .safeParse(credentials);

        if (!parsedCredentials.success) {
          return null;
        }

        const { email, password } = parsedCredentials.data;

        try {
          const user = await db.user.findUnique({ where: { email } });

          if (!user) return null;

          const passwordsMatch = await bcrypt.compare(password, user.password);
          if (!passwordsMatch) return null;

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          };
        } catch (err) {
          // Do not throw here — NextAuth will convert thrown errors into CallbackRouteError
          // which surfaced in the UI. Instead, log and return null so sign-in fails cleanly.
          // Log detailed error in development, minimal in production.
          if (process.env.NODE_ENV !== "production") {
            console.error("[auth] authorize() caught error:", err);
          } else {
            console.error("[auth] authorize() failed to access database");
          }
          // Development fallback: if DB is unreachable, allow signing in with in-repo dev users
          if (process.env.NODE_ENV !== "production") {
            try {
              // dynamic import so this code path is only used in dev
              const m = await import("./lib/devUsers");
              const devUsers = m.getDevUsers ? m.getDevUsers() : (m.DEV_USERS || m.default || []);
              const devUser = devUsers.find((u) => u.email === parsedCredentials.data.email);
              if (devUser) {
                const match = await bcrypt.compare(parsedCredentials.data.password, devUser.password);
                if (match) {
                  return {
                    id: devUser.id,
                    name: devUser.name,
                    email: devUser.email,
                    role: devUser.role,
                  };
                }
              }
            } catch (e) {
              console.error("[auth] dev fallback failed:", e);
            }
          }
          return null;
        }
      },
    }),
  ],
});
