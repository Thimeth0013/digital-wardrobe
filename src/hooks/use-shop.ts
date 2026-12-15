"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, type ItemDto } from "@/lib/api/client";
import type { ShopRequest } from "@/lib/db/shop";
import type { CreateShopBody } from "@/lib/shop/suggestions";

/** A shopping request as it arrives over JSON (dates are ISO strings). */
export type ShopRequestDto = Omit<ShopRequest, "createdAt"> & { createdAt: string };

const SHOP = "shop";

export function useShopRequests() {
  return useQuery({
    queryKey: [SHOP],
    queryFn: () => apiFetch<{ requests: ShopRequestDto[] }>("/api/shop").then((r) => r.requests),
  });
}

export function useShopRequest(id: string | null) {
  return useQuery({
    queryKey: [SHOP, id],
    enabled: !!id,
    queryFn: () => apiFetch<{ request: ShopRequestDto; items: ItemDto[] }>(`/api/shop/${id}`),
  });
}

export function useCreateShopRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateShopBody) =>
      apiFetch<{ request: ShopRequestDto }>("/api/shop", { method: "POST", json: body }).then((r) => r.request),
    onSuccess: () => qc.invalidateQueries({ queryKey: [SHOP] }),
  });
}

export function useDeleteShopRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/shop/${id}`, { method: "DELETE" }),
    onSettled: () => qc.invalidateQueries({ queryKey: [SHOP] }),
  });
}
