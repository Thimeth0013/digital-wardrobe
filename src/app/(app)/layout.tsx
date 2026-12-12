import { Settings } from "lucide-react";
import Link from "next/link";
import { TabBar } from "@/components/tab-bar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
      <header className="flex items-center justify-between px-4 pt-2">
        <span className="text-lg font-semibold">Wardrobe</span>
        <Link
          href="/settings"
          aria-label="Settings"
          className="flex size-12 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted focus-visible:bg-muted"
        >
          <Settings className="size-6" aria-hidden />
        </Link>
      </header>
      {/* Bottom padding keeps content clear of the fixed tab bar. */}
      <main className="flex-1 px-4 pb-28">{children}</main>
      <TabBar />
    </div>
  );
}
