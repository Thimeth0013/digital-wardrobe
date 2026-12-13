"use client";

import { ArrowUpRight } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { usePlans } from "@/hooks/use-plans";
import { PlannerForm } from "./planner-form";
import { PlanView } from "./plan-view";

/** The Outfit tab: plan form and recent plans, or one plan (?plan=<id>). */
export function OutfitScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const planId = params.get("plan");
  const { data: plans } = usePlans();

  if (planId) return <PlanView planId={planId} onBack={() => router.push(pathname)} />;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-script text-[2.6rem] leading-[1.05] font-normal tracking-normal">Plan outfits</h1>
      <PlannerForm onCreated={(id) => router.push(`${pathname}?plan=${id}`)} />
      {plans && plans.length > 0 && (
        <section aria-label="Your plans" className="flex flex-col gap-3">
          <h2 className="text-2xl leading-tight font-semibold">Your plans</h2>
          <ul className="flex flex-col gap-2">
            {plans.map((p) => {
              const outfits = p.days.reduce((n, d) => n + d.outfits.length, 0);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => router.push(`${pathname}?plan=${p.id}`)}
                    className="flex min-h-16 w-full items-center justify-between gap-3 rounded-[20px] bg-card px-4 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-base font-semibold">{p.place || "Outfit plan"}</span>
                      <span className="text-sm text-muted-foreground">
                        {p.days.length} {p.days.length === 1 ? "day" : "days"}, {outfits} {outfits === 1 ? "outfit" : "outfits"},{" "}
                        {new Date(p.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                      </span>
                    </span>
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <ArrowUpRight className="size-4" aria-hidden />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
