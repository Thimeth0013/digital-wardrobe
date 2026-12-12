import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { signOutAction } from "./actions";

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6 pt-4">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <Suspense fallback={<p className="text-base text-muted-foreground">&nbsp;</p>}>
        <SignedInAs />
      </Suspense>
      <form action={signOutAction}>
        <Button type="submit" variant="outline" size="xl" className="w-full">
          Sign out
        </Button>
      </form>
    </div>
  );
}

async function SignedInAs() {
  const session = await auth();
  const who = session?.user?.name ?? session?.user?.email;
  if (!who) return null;
  return <p className="text-base text-muted-foreground">Signed in as {who}</p>;
}
