import { Settings } from "lucide-react";
import Link from "next/link";
import { TabBar } from "@/components/tab-bar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
      <header className="flex justify-end px-4 pt-3">
        <Link
          href="/settings"
          aria-label="Settings"
          className="flex size-12 items-center justify-center rounded-full bg-card outline-none focus-visible:ring-3 focus-visible:ring-black/25"
        >
          <Settings className="size-5" aria-hidden />
        </Link>
      </header>
      {/* Bottom padding keeps content clear of the floating tab bar. */}
      <main className="flex-1 px-4 pb-32">{children}</main>
      <TabBar />
    </div>
  );
}
