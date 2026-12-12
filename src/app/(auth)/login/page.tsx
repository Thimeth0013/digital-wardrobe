import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-10 p-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-4xl font-semibold tracking-tight">Wardrobe</h1>
        <p className="text-lg text-muted-foreground">Your clothes, and what to wear today.</p>
      </div>
      {/* LoginForm reads the URL (error, callbackUrl), so it renders per request. */}
      <Suspense
        fallback={
          <Button size="xl" className="w-full" disabled>
            Continue with Google
          </Button>
        }
      >
        <LoginForm />
      </Suspense>
    </main>
  );
}
