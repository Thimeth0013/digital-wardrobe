"use client";

import { useCallback, useRef, useState } from "react";
import { apiFetch, ApiClientError, type ItemDto } from "@/lib/api/client";
import { compressPhoto, UnsupportedPhotoError } from "@/lib/images/client-compress";
import type { EmptyReason } from "@/lib/photos/ingest-photo";
import { useInvalidateItems } from "./use-items";

const CONCURRENCY = 3;

export type UploadStatus = "waiting" | "preparing" | "finding" | "done" | "empty" | "failed";

export type UploadEntry = {
  id: string;
  file: File;
  status: UploadStatus;
  found?: number;
  message?: string;
};

const EMPTY_MESSAGES: Record<EmptyReason, string> = {
  none_found: "No clothes found in this photo.",
  ai_busy: "Couldn't read this photo just now.",
  ai_quota: "The free AI limit for today is used up. Try again tomorrow, or add items by hand.",
};

type PhotoResponse = { items: ItemDto[]; emptyReason?: EmptyReason };

/** Upload photos one per request, 3 at a time, with a status line per photo (spec 5.1). */
export function usePhotoUpload() {
  const [entries, setEntries] = useState<UploadEntry[]>([]);
  const queue = useRef<string[]>([]);
  const files = useRef(new Map<string, File>());
  const running = useRef(0);
  const invalidate = useInvalidateItems();

  const update = useCallback((id: string, patch: Partial<UploadEntry>) => {
    setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }, []);

  const uploadOne = useCallback(
    async (id: string) => {
      const file = files.current.get(id)!;
      try {
        update(id, { status: "preparing", message: undefined });
        const compressed = await compressPhoto(file);
        update(id, { status: "finding" });
        const form = new FormData();
        form.append("photo", compressed, file.name.replace(/\.[^.]+$/, "") + ".jpg");
        const res = await apiFetch<PhotoResponse>("/api/photos", { method: "POST", body: form });
        if (res.items.length > 0) {
          update(id, { status: "done", found: res.items.length });
        } else {
          update(id, { status: "empty", message: EMPTY_MESSAGES[res.emptyReason ?? "none_found"] });
        }
        invalidate();
      } catch (err) {
        const message =
          err instanceof UnsupportedPhotoError || err instanceof ApiClientError
            ? err.message
            : "Something went wrong with this photo.";
        update(id, { status: "failed", message });
      }
    },
    [invalidate, update],
  );

  /** Start workers up to the limit; each drains the shared queue, so no recursion is needed. */
  const pump = useCallback(() => {
    while (running.current < CONCURRENCY && queue.current.length > 0) {
      running.current++;
      void (async () => {
        for (let id = queue.current.shift(); id; id = queue.current.shift()) await uploadOne(id);
        running.current--;
      })();
    }
  }, [uploadOne]);

  const addFiles = useCallback(
    (list: FileList | File[]) => {
      const added = Array.from(list).map((file) => {
        const id = crypto.randomUUID();
        files.current.set(id, file);
        return { id, file, status: "waiting" as const };
      });
      setEntries((prev) => [...prev, ...added]);
      queue.current.push(...added.map((e) => e.id));
      pump();
    },
    [pump],
  );

  const retry = useCallback(
    (id: string) => {
      update(id, { status: "waiting", message: undefined });
      queue.current.push(id);
      pump();
    },
    [pump, update],
  );

  const clearFinished = useCallback(() => {
    setEntries((list) => list.filter((e) => e.status !== "done" && e.status !== "empty"));
  }, []);

  const busy = entries.some((e) => e.status === "waiting" || e.status === "preparing" || e.status === "finding");
  return { entries, addFiles, retry, clearFinished, busy };
}
