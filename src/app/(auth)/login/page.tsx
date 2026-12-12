import { Suspense } from "react";
import { GarmentTile } from "@/components/garment-tile";
import { Button } from "@/components/ui/button";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-end gap-10 px-4 pt-10 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {/* A small wardrobe of tiles: the same tinted tiles the app uses for every piece. */}
      <div aria-hidden className="grid flex-1 grid-cols-2 grid-rows-2 gap-3">
        <GarmentTile item={{ category: "dress", color: "green", colorHex: "#5e7a5a" }} className="row-span-2" iconClassName="size-1/2" />
        <GarmentTile item={{ category: "tshirt", color: "beige" }} iconClassName="size-1/2" />
        <GarmentTile item={{ category: "trousers", color: "navy" }} iconClassName="size-1/2" />
      </div>
      <h1 className="text-[2.75rem] leading-[1.05] tracking-tight">
        <span className="font-normal">Know what&apos;s in your wardrobe.</span>{" "}
        <span className="font-bold">Know what to wear.</span>
      </h1>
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
