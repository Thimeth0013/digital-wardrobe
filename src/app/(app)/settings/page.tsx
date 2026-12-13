import { ArrowLeft } from "lucide-react";
import Link from "next/link";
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
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-script text-[2.6rem] leading-[1.05] font-normal tracking-normal">Profile</h1>
        <Link
          href="/wardrobe"
          aria-label="Back to your wardrobe"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-card outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
      </div>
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
