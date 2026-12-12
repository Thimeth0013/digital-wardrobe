"use client";

import { useSearchParams } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "./actions";

const ERROR_MESSAGES: Record<string, string> = {
  AccessDenied: "This Google account can't use the app yet. Ask the person who set it up to add your email.",
};
const FALLBACK_ERROR = "Signing in didn't work. Please try again.";

export function LoginForm() {
  const params = useSearchParams();
  const error = params.get("error");

  return (
    <form action={signInWithGoogle} className="flex w-full flex-col gap-4">
      <input type="hidden" name="callbackUrl" value={params.get("callbackUrl") ?? ""} />
      {error && (
        <p role="alert" className="rounded-[20px] bg-card p-4 text-base">
          {ERROR_MESSAGES[error] ?? FALLBACK_ERROR}
        </p>
      )}
      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="xl" className="w-full" disabled={pending}>
      {pending ? (
        <>
          <Spinner /> Opening Google
        </>
      ) : (
        "Continue with Google"
      )}
    </Button>
  );
}
