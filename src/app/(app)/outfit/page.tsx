import { Suspense } from "react";
import { OutfitScreen } from "@/components/outfit-screen";

export default function OutfitPage() {
  return (
    // OutfitScreen reads ?plan= from the URL, so it renders per request.
    <Suspense fallback={<h1 className="font-script text-[2.25rem] leading-tight font-semibold">Plan outfits</h1>}>
      <OutfitScreen />
    </Suspense>
  );
}
