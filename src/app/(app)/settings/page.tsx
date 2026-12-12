import { connection } from "next/server";
import { Suspense } from "react";
import { PhotoSwitch } from "@/components/photo-switch";
import { ThemeSwitch } from "@/components/theme-switch";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { signOutAction } from "./actions";

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[2rem] leading-tight font-semibold">Profile</h1>
      <section className="rounded-[28px] bg-card p-5">
        <ThemeSwitch />
      </section>
      <section className="rounded-[28px] bg-card p-5">
        <PhotoSwitch />
      </section>
      <section className="flex flex-col gap-4 rounded-[28px] bg-card p-5">
        <Suspense fallback={<p className="min-h-6 text-base text-muted-foreground">&nbsp;</p>}>
          <SignedInAs />
        </Suspense>
        <form action={signOutAction}>
          <Button type="submit" variant="destructive" size="xl" className="w-full">
            Sign out
          </Button>
        </form>
      </section>
    </div>
  );
}

async function SignedInAs() {
  // auth() uses crypto randomness, so it must run per request, never during prerender.
  await connection();
  const session = await auth();
  const who = session?.user?.name ?? session?.user?.email;
  if (!who) return null;
  return (
    <p className="text-base">
      <span className="text-muted-foreground">Signed in as</span> <span className="font-semibold">{who}</span>
    </p>
  );
}
