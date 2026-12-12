"use server";

import { LOGIN_PATH } from "@/lib/access";
import { signOut } from "@/lib/auth";

export async function signOutAction() {
  await signOut({ redirectTo: LOGIN_PATH });
}
