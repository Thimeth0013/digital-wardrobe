import { connection } from "next/server";
import { Suspense } from "react";
import { Greeting } from "@/components/greeting";
import { WardrobeGrid } from "@/components/wardrobe-grid";
import { auth } from "@/lib/auth";

export default function WardrobePage() {
  return (
    <div className="flex flex-col gap-6">
      {/* The name needs the session, so it streams in; the greeting itself uses the phone's clock. */}
      <Suspense fallback={<Greeting />}>
        <NamedGreeting />
      </Suspense>
      <WardrobeGrid />
    </div>
  );
}

async function NamedGreeting() {
  // auth() uses crypto randomness, so it must run per request, never during prerender.
  await connection();
  const session = await auth();
  const firstName = session?.user?.name?.split(" ")[0];
  return <Greeting name={firstName} />;
}
