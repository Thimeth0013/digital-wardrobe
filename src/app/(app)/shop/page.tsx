import { Suspense } from "react";
import { ShopScreen } from "@/components/shop-screen";

export default function ShopPage() {
  return (
    // ShopScreen reads ?request= from the URL, so it renders per request.
    <Suspense fallback={<h1 className="font-script text-[2.6rem] leading-[1.05] font-normal tracking-normal">Shop</h1>}>
      <ShopScreen />
    </Suspense>
  );
}
