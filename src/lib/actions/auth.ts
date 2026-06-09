"use server";

import { signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";

/**
 * Returns:
 *  undefined  → initial / not yet submitted
 *  "OK"       → sign-in succeeded (client handles navigation via router.push)
 *  string     → error message to display
 *
 * We intentionally do NOT call redirect() here because useActionState dispatches
 * the server action via a fetch() POST — the client cannot handle a redirect
 * response from a server action and throws "An unexpected response was received".
 * Instead we return "OK" and let the client navigate with router.push("/").
 */
export async function authenticate(
  prevState: string | undefined,
  formData: FormData
): Promise<string | undefined> {
  const email = formData.get("email");
  const password = formData.get("password");

  if (!email || !password) {
    return "Please enter both email and password.";
  }

  try {
    // redirect: false → Auth.js sets the session cookie but does NOT throw
    // NEXT_REDIRECT. The cookie is included in the action response headers,
    // so the browser has it by the time router.push("/") executes client-side.
    await signIn("credentials", {
      email: email.toString(),
      password: password.toString(),
      redirect: false,
    });
    return "OK";
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return "Invalid email or password.";
        default:
          console.error("[auth] AuthError:", error);
          return `Authentication failed: ${error.message}`;
      }
    }
    console.error("[auth] Unexpected sign-in error:", error);
    return `Authentication failed: ${error instanceof Error ? error.message : String(error)}`;
  }
}

export async function logOut() {
  await signOut({ redirectTo: "/login" });
}
