import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isApiAuthRoute = nextUrl.pathname.startsWith("/api/auth");
      const isLoginRoute = nextUrl.pathname === "/login";
      const isAdminRoute = nextUrl.pathname.startsWith("/admin");
      const isDashboardRoute = nextUrl.pathname.startsWith("/dashboard");

      if (isApiAuthRoute) {
        return true;
      }

      if (isLoginRoute) {
        if (isLoggedIn) {
          // Redirect logged-in users to their respective home dashboards
          const role = auth.user.role;
          if (role === "ADMIN") {
            return Response.redirect(new URL("/admin/dashboard", nextUrl));
          } else {
            return Response.redirect(new URL("/dashboard/products", nextUrl));
          }
        }
        return true;
      }

      if (isAdminRoute || isDashboardRoute) {
        if (!isLoggedIn) {
          return false; // Redirect to login page
        }

        // Role authorization check
        const role = auth.user.role;
        if (isAdminRoute && role !== "ADMIN") {
          return Response.redirect(new URL("/dashboard/products", nextUrl)); // Unauthorized seller redirect
        }

        return true;
      }

      // Root path "/" redirects based on role
      if (nextUrl.pathname === "/") {
        if (isLoggedIn) {
          const role = auth.user.role;
          if (role === "ADMIN") {
            return Response.redirect(new URL("/admin/dashboard", nextUrl));
          } else {
            return Response.redirect(new URL("/dashboard/products", nextUrl));
          }
        } else {
          return Response.redirect(new URL("/login", nextUrl));
        }
      }

      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.id = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (token && session.user) {
        session.user.role = token.role as "ADMIN" | "USER";
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  providers: [], // Configured in auth.ts
} satisfies NextAuthConfig;
