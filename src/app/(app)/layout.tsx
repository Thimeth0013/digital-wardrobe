import { TabBar } from "@/components/tab-bar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
      {/* Top padding for the notch; bottom padding keeps content clear of the floating tab bar. */}
      <main className="flex-1 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-32">{children}</main>
      <TabBar />
    </div>
  );
}
