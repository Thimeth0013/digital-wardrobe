"use client";

import { ArrowLeft, ArrowUpRight, Plus, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useItems } from "@/hooks/use-items";
import { useCreateShopRequest, useDeleteShopRequest, useShopRequest, useShopRequests, type ShopRequestDto } from "@/hooks/use-shop";
import type { ItemDto } from "@/lib/api/client";
import { MAX_WISHES } from "@/lib/outfits/schemas";
import { itemDetail, itemName } from "@/lib/wardrobe/describe";
import { LABELS, OCCASIONS, type Occasion } from "@/lib/wardrobe/enums";
import { AiWorking } from "./ai-working";
import { Chip } from "./chip";
import { ConfirmDialog } from "./confirm-dialog";
import { GarmentTile } from "./garment-tile";
import { PiecePickerSheet } from "./piece-picker-sheet";
import { Skeleton } from "./spinner";
import { SwipeToDelete } from "./swipe-to-delete";

const titleOf = (ids: string[], byId: Map<string, ItemDto>) => {
  const first = byId.get(ids[0]);
  const name = first ? itemName(first) : "Your pieces";
  return ids.length > 1 ? `${name} + ${ids.length - 1} more` : name;
};

/** The Shop tab: pick pieces and ask what to buy, past requests, or one request (?request=<id>). */
export function ShopScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const requestId = params.get("request");

  if (requestId) return <ShopIdeas id={requestId} onBack={() => router.push(pathname)} />;
  return <ShopHome onOpen={(id) => router.push(`${pathname}?request=${id}`)} />;
}

function ShopHome({ onOpen }: { onOpen: (id: string) => void }) {
  const { data: items } = useItems(["active"]);
  const { data: requests } = useShopRequests();
  const create = useCreateShopRequest();
  const remove = useDeleteShopRequest();
  const [picked, setPicked] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const [occasion, setOccasion] = useState<Occasion | undefined>();
  const [wishes, setWishes] = useState("");
  const [toDelete, setToDelete] = useState<ShopRequestDto | null>(null);

  const byId = new Map((items ?? []).map((i) => [i.id, i]));
  const pickedItems = picked.map((id) => byId.get(id)).filter((i): i is ItemDto => !!i);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-script text-[2.6rem] leading-[1.05] font-normal tracking-normal">Shop</h1>

      <div className="flex flex-col gap-6 rounded-[28px] bg-card p-5">
        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">What do you want to style?</h2>
          <div className="-mx-5 -mt-2 flex gap-3 overflow-x-auto px-5 pt-2 pb-1 [&>*]:shrink-0">
            {pickedItems.map((item) => (
              <div key={item.id} className="relative flex w-24 animate-in flex-col gap-1.5 duration-300 fade-in zoom-in-95">
                <GarmentTile item={item} className="aspect-square w-full" />
                <span className="line-clamp-2 text-sm leading-snug">{itemName(item)}</span>
                <button
                  type="button"
                  aria-label={`Remove ${itemName(item)}`}
                  onClick={() => setPicked((p) => p.filter((x) => x !== item.id))}
                  className="absolute -top-1.5 -right-1.5 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-foreground/30"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setPicking(true)}
              disabled={!items?.length}
              className="flex aspect-square w-24 flex-col items-center justify-center gap-1 rounded-[20px] bg-secondary text-sm font-semibold outline-none disabled:opacity-40 focus-visible:ring-3 focus-visible:ring-foreground/25"
            >
              <Plus className="size-6" aria-hidden />
              {picked.length ? "Change" : "Pick pieces"}
            </button>
          </div>
          {items && items.length === 0 && <p className="text-base text-muted-foreground">Add clothes first.</p>}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">What for?</h2>
          <div role="group" aria-label="What for" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [&>*]:shrink-0">
            {OCCASIONS.map((o) => (
              <Chip key={o} selected={occasion === o} onClick={() => setOccasion(occasion === o ? undefined : o)}>
                {LABELS.occasion[o]}
              </Chip>
            ))}
          </div>
        </section>

        <label className="flex flex-col gap-3">
          <span className="text-base font-semibold">Any ideas?</span>
          <textarea
            value={wishes}
            onChange={(e) => setWishes(e.target.value)}
            maxLength={MAX_WISHES}
            rows={2}
            placeholder="Optional, e.g. under 5000 rupees"
            className="resize-none rounded-[20px] bg-secondary px-5 py-4 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-foreground/25"
          />
        </label>

        {create.error && <p role="alert" className="animate-in text-destructive fade-in">{create.error.message}</p>}
        {create.isPending ? (
          <AiWorking
            className="animate-in duration-300 fade-in zoom-in-95"
            title="Finding ideas"
            steps={[
              "Looking at your pieces…",
              "Checking your wardrobe…",
              "Skipping what you own…",
              "Matching colours…",
              "Checking the occasion…",
              "Finding pieces that pair…",
              "Picking new clothes…",
              "Writing reasons…",
            ]}
          />
        ) : (
          <Button
            size="xl"
            disabled={picked.length === 0}
            onClick={() =>
              create.mutate(
                { itemIds: picked, ...(occasion ? { occasion } : {}), ...(wishes.trim() ? { wishes: wishes.trim() } : {}) },
                { onSuccess: (r) => onOpen(r.id) },
              )
            }
          >
            Get ideas
          </Button>
        )}
      </div>

      {requests && requests.length > 0 && (
        <section aria-label="Your ideas" className="flex flex-col gap-3">
          <h2 className="text-2xl leading-tight font-semibold">Your ideas</h2>
          <ul className="flex flex-col gap-2">
            {requests.map((r) => (
              <li key={r.id} className="animate-in duration-300 fade-in">
                <SwipeToDelete label={titleOf(r.itemIds, byId)} onOpen={() => onOpen(r.id)} onRequestDelete={() => setToDelete(r)}>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-base font-semibold">{titleOf(r.itemIds, byId)}</span>
                    <span className="text-sm text-muted-foreground">
                      {r.suggestions.length} {r.suggestions.length === 1 ? "idea" : "ideas"},{" "}
                      {new Date(r.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                    </span>
                  </span>
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <ArrowUpRight className="size-4" aria-hidden />
                  </span>
                </SwipeToDelete>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">Swipe left to delete.</p>
        </section>
      )}

      <PiecePickerSheet
        open={picking}
        items={items ?? []}
        selected={picked}
        onDone={(ids) => {
          setPicked(ids);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => {
          if (!o) {
            setToDelete(null);
            remove.reset();
          }
        }}
        title="Delete these ideas?"
        description="They will be deleted."
        confirmLabel="Delete"
        pending={remove.isPending}
        error={remove.error?.message}
        onConfirm={() => toDelete && remove.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })}
      />
    </div>
  );
}

function ShopIdeas({ id, onBack }: { id: string; onBack: () => void }) {
  const { data, isPending, error } = useShopRequest(id);
  const remove = useDeleteShopRequest();
  const [confirm, setConfirm] = useState(false);

  const back = (
    <button
      type="button"
      onClick={onBack}
      aria-label="Back to shop"
      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-card outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
    >
      <ArrowLeft className="size-5" aria-hidden />
    </button>
  );

  if (isPending)
    return (
      <div className="flex flex-col gap-6" role="status" aria-label="Opening ideas">
        <div className="flex justify-end">{back}</div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3 rounded-[28px] bg-card p-2.5">
            <Skeleton className="size-24 shrink-0" />
            <div className="flex flex-1 flex-col gap-2 py-2">
              <Skeleton className="h-5 w-3/4 rounded-full" />
              <Skeleton className="h-4 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  if (error || !data)
    return (
      <div className="flex flex-col gap-4">
        <div className="flex justify-end">{back}</div>
        <p role="alert">{error?.message ?? "Ideas not found."}</p>
      </div>
    );

  const { request, items } = data;
  const byId = new Map(items.map((i) => [i.id, i]));
  const names = (ids: string[]) =>
    ids
      .map((i) => byId.get(i))
      .filter((i): i is ItemDto => !!i)
      .map((i) => itemName(i).toLowerCase());

  return (
    <div className="flex animate-in flex-col gap-6 duration-500 fade-in">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-script text-[2.6rem] leading-[1.05] font-normal tracking-normal">Ideas to buy</h1>
        {back}
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold">For</h2>
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [&>*]:shrink-0">
          {request.itemIds.map((pid) => {
            const item = byId.get(pid);
            if (!item) return null;
            return (
              <div key={pid} className="flex w-20 flex-col gap-1.5">
                <GarmentTile item={item} className="aspect-square w-full" />
                <span className="line-clamp-2 text-xs leading-snug">{itemName(item)}</span>
              </div>
            );
          })}
        </div>
        {(request.occasion || request.wishes) && (
          <p className="text-base text-muted-foreground">
            {[request.occasion && LABELS.occasion[request.occasion], request.wishes].filter(Boolean).join(", ")}
          </p>
        )}
      </section>

      <ul className="flex flex-col gap-3">
        {request.suggestions.map((s, i) => (
          <li
            key={`${s.category}-${s.color}`}
            className="flex animate-in gap-3 rounded-[28px] bg-card p-2.5 duration-500 fill-mode-both fade-in slide-in-from-bottom-2"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <GarmentTile item={s} className="size-24 shrink-0" iconClassName="size-2/3" />
            <div className="flex min-w-0 flex-1 flex-col gap-1 py-1.5 pr-2">
              <span className="text-lg leading-snug font-semibold">{itemName(s)}</span>
              {(s.sleeve || s.length) && <span className="text-sm text-muted-foreground">{itemDetail({ ...s, occasions: [] })}</span>}
              <span className="text-base leading-snug">{s.reason}</span>
              <span className="text-sm text-muted-foreground">Goes with {names(s.pairsWith).join(", ") || "your pieces"}</span>
            </div>
          </li>
        ))}
      </ul>

      <Button size="xl" variant="destructive" onClick={() => setConfirm(true)}>
        Delete these ideas
      </Button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={(o) => {
          setConfirm(o);
          if (!o) remove.reset();
        }}
        title="Delete these ideas?"
        description="They will be deleted."
        confirmLabel="Delete"
        pending={remove.isPending}
        error={remove.error?.message}
        onConfirm={() => remove.mutate(request.id, { onSuccess: onBack })}
      />
    </div>
  );
}
