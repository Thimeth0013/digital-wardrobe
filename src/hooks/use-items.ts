"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { apiFetch, type ItemDto } from "@/lib/api/client";
import type { ItemPatchBody } from "@/lib/wardrobe/api-schemas";
import type { Status } from "@/lib/wardrobe/enums";
import type { ItemAttributes } from "@/lib/wardrobe/schemas";

const ITEMS = "items";

/** Items with any of the given statuses, newest first (items from one photo stay in photo order). */
export function useItems(statuses: Status[]) {
  return useQuery({
    queryKey: [ITEMS, statuses.join(",")],
    queryFn: () => apiFetch<{ items: ItemDto[] }>(`/api/items?status=${statuses.join(",")}`).then((r) => r.items),
  });
}

/** Apply `fn` to the item in every cached item list; returns a rollback. */
function patchCached(qc: QueryClient, id: string, fn: (item: ItemDto) => ItemDto | null) {
  const snapshot = qc.getQueriesData<ItemDto[]>({ queryKey: [ITEMS] });
  qc.setQueriesData<ItemDto[]>({ queryKey: [ITEMS] }, (list) =>
    list?.flatMap((item) => {
      if (item.id !== id) return [item];
      const next = fn(item);
      return next ? [next] : [];
    }),
  );
  return () => snapshot.forEach(([key, data]) => qc.setQueryData(key, data));
}

/** Optimistically applies simple field edits; the server recomputes derived fields. */
export function useUpdateItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: ItemPatchBody }) =>
      apiFetch<{ item: ItemDto }>(`/api/items/${id}`, { method: "PATCH", json: patch }).then((r) => r.item),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: [ITEMS] });
      const fields: Record<string, unknown> = { ...patch };
      delete fields.useWholePhoto; // server-side work; nothing to show optimistically
      return patchCached(qc, id, (item) => {
        const next: Record<string, unknown> = { ...item };
        for (const [k, v] of Object.entries(fields)) {
          if (v === null) delete next[k];
          else next[k] = v;
        }
        return next as ItemDto;
      });
    },
    onError: (_err, _vars, rollback) => rollback?.(),
    onSettled: () => qc.invalidateQueries({ queryKey: [ITEMS] }),
  });
}

export function useDeleteItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/items/${id}`, { method: "DELETE" }),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: [ITEMS] });
      return patchCached(qc, id, () => null);
    },
    onError: (_err, _id, rollback) => rollback?.(),
    onSettled: () => qc.invalidateQueries({ queryKey: [ITEMS] }),
  });
}

export function useConfirmItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) =>
      apiFetch<{ confirmed: number }>("/api/items/confirm", { method: "POST", json: { ids } }),
    onSettled: () => qc.invalidateQueries({ queryKey: [ITEMS] }),
  });
}

export function useCreateItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (attributes: ItemAttributes) =>
      apiFetch<{ item: ItemDto }>("/api/items", { method: "POST", json: attributes }).then((r) => r.item),
    onSettled: () => qc.invalidateQueries({ queryKey: [ITEMS] }),
  });
}

export function useInvalidateItems() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: [ITEMS] });
}
