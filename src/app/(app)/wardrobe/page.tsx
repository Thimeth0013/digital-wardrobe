import { connection } from "next/server";
import { Suspense } from "react";
import { Greeting } from "@/components/greeting";
import { ProfileButton } from "@/components/profile-button";
import { WardrobeGrid } from "@/components/wardrobe-grid";
import { auth } from "@/lib/auth";

export default function WardrobePage() {
  return (
    <div className="flex flex-col gap-6">
      {/* The name and photo need the session, so they stream in; the greeting uses the phone's clock. */}
      <Suspense fallback={<HomeHeader />}>
        <SignedInHeader />
      </Suspense>
      <WardrobeGrid />
    </div>
  );
}

function HomeHeader({ name, image }: { name?: string | null; image?: string | null }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <Greeting name={name?.split(" ")[0]} />
      <ProfileButton name={name} image={image} />
    </div>
  );
}

async function SignedInHeader() {
  // auth() uses crypto randomness, so it must run per request, never during prerender.
  await connection();
  const session = await auth();
  return <HomeHeader name={session?.user?.name} image={session?.user?.image} />;
}
