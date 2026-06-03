"use server";

import { signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";

export async function authenticate(
  prevState: string | undefined,
  formData: FormData
) {
  try {
    const email = formData.get("email");
    const password = formData.get("password");

    if (!email || !password) {
      return "Please enter both email and password.";
    }

    await signIn("credentials", {
      email: email.toString(),
      password: password.toString(),
      redirect: true,
      redirectTo: "/", // Redirects automatically based on role in auth.config
    });
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return "Invalid email or password.";
        default:
          return "Authentication failed. Please try again.";
      }
    }
    throw error;
  }
}

export async function logOut() {
  await signOut({ redirectTo: "/login" });
}
