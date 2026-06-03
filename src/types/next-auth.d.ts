import { DefaultSession, DefaultUser } from "next-auth";

declare module "next-auth" {
  interface User extends DefaultUser {
    role: "ADMIN" | "USER";
  }

  interface Session {
    user: {
      role: "ADMIN" | "USER";
      id: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "ADMIN" | "USER";
    id?: string;
  }
}
