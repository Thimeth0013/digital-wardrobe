"use server";

import { safeCallbackUrl } from "@/lib/access";
import { signIn } from "@/lib/auth";

export async function signInWithGoogle(formData: FormData) {
  const callbackUrl = formData.get("callbackUrl");
  await signIn("google", {
    redirectTo: safeCallbackUrl(typeof callbackUrl === "string" ? callbackUrl : null),
  });
}
