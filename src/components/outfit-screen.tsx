"use client";

import { ArrowUpRight } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useDeletePlan, usePlans, type PlanDto } from "@/hooks/use-plans";
import { ConfirmDialog } from "./confirm-dialog";
import { PlannerForm } from "./planner-form";
import { PlanView } from "./plan-view";
import { SwipeToDelete } from "./swipe-to-delete";

/** The Outfit tab: plan form and recent plans, or one plan (?plan=<id>). */
export function OutfitScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const planId = params.get("plan");
  const { data: plans } = usePlans();
  const remove = useDeletePlan();
  const [toDelete, setToDelete] = useState<PlanDto | null>(null);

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
                <li key={p.id} className="animate-in duration-300 fade-in">
                  <SwipeToDelete
                    label={`${p.place || "Outfit plan"}, ${p.days.length} ${p.days.length === 1 ? "day" : "days"}`}
                    onOpen={() => router.push(`${pathname}?plan=${p.id}`)}
                    onRequestDelete={() => setToDelete(p)}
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
                  </SwipeToDelete>
                </li>
              );
            })}
          </ul>
          <p className="text-sm text-muted-foreground">Swipe a plan left to delete it.</p>
        </section>
      )}
      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => {
          if (!o) {
            setToDelete(null);
            remove.reset();
          }
        }}
        title="Delete this plan?"
        description={`${toDelete?.place || "This plan"} will be deleted.`}
        confirmLabel="Delete plan"
        pending={remove.isPending}
        error={remove.error?.message}
        onConfirm={() => toDelete && remove.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })}
      />
    </div>
  );
}
