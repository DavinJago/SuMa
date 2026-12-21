"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";

export async function login(prevState, formData) {
  try {
    await signIn("credentials", {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) return { error: "Email atau kata sandi salah." };
    throw error; // a successful login "throws" a redirect, which Next.js must see
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
