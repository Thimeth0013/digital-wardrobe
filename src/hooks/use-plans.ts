"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, type ItemDto } from "@/lib/api/client";
import type { Plan } from "@/lib/db/plans";
import type { CreatePlanBody } from "@/lib/outfits/schemas";

/** A plan as it arrives over JSON (dates are ISO strings). */
export type PlanDto = Omit<Plan, "createdAt" | "days"> & {
  createdAt: string;
  days: Array<Omit<Plan["days"][number], "outfits"> & { outfits: Array<Omit<Plan["days"][number]["outfits"][number], "wornAt"> & { wornAt?: string }> }>;
};

const PLANS = "plans";

export function usePlans() {
  return useQuery({
    queryKey: [PLANS],
    queryFn: () => apiFetch<{ plans: PlanDto[] }>("/api/plans").then((r) => r.plans),
  });
}

export function usePlan(id: string | null) {
  return useQuery({
    queryKey: [PLANS, id],
    enabled: !!id,
    queryFn: () => apiFetch<{ plan: PlanDto; items: ItemDto[] }>(`/api/plans/${id}`),
  });
}

export function useCreatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreatePlanBody) =>
      apiFetch<{ plan: PlanDto }>("/api/plans", { method: "POST", json: body }).then((r) => r.plan),
    onSuccess: () => qc.invalidateQueries({ queryKey: [PLANS] }),
  });
}

/** Swap or wear one outfit; both return the updated plan. */
export function useOutfitAction(planId: string, action: "swap" | "worn") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ref: { day: number; key: string }) =>
      apiFetch<{ plan: PlanDto }>(`/api/plans/${planId}/${action}`, { method: "POST", json: ref }).then((r) => r.plan),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: [PLANS] });
      // Wearing changes lastWornAt on items.
      if (action === "worn") qc.invalidateQueries({ queryKey: ["items"] });
    },
  });
}

export function useDeletePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/plans/${id}`, { method: "DELETE" }),
    onSettled: () => qc.invalidateQueries({ queryKey: [PLANS] }),
  });
}
