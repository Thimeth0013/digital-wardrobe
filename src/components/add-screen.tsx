"use client";

import { Camera, PenLine, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { usePhotoUpload, type UploadEntry } from "@/hooks/use-photo-upload";
import { ManualAddSheet } from "./manual-add-sheet";
import { ReviewStack } from "./review-stack";

const STATUS_TEXT: Record<UploadEntry["status"], string> = {
  waiting: "Waiting…",
  preparing: "Getting ready…",
  finding: "Finding clothes…",
  done: "Done",
  empty: "",
  failed: "",
};

export function AddScreen() {
  const input = useRef<HTMLInputElement>(null);
  const [manual, setManual] = useState(false);
  const upload = usePhotoUpload();

  return (
    <div className="flex flex-col gap-8 pt-4">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">Add clothes</h1>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.length) upload.addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <Button size="xl" className="h-20 text-lg" onClick={() => input.current?.click()}>
          <Camera aria-hidden /> Choose photos
        </Button>
        <Button size="xl" variant="outline" className="h-16 text-lg" onClick={() => setManual(true)}>
          <PenLine aria-hidden /> Add by hand
        </Button>
      </div>

      {upload.entries.length > 0 && (
        <section aria-label="Uploads" className="flex flex-col gap-2">
          <ul className="flex flex-col gap-2">
            {upload.entries.map((e) => (
              <li key={e.id} className="flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-muted-foreground">{e.file.name}</span>
                  <span className="block text-base">
                    {e.status === "done"
                      ? `Found ${e.found} ${e.found === 1 ? "item" : "items"}`
                      : (e.message ?? STATUS_TEXT[e.status])}
                  </span>
                </span>
                {(e.status === "failed" || e.status === "empty") && (
                  <Button size="xl" variant="outline" className="h-12 shrink-0" onClick={() => upload.retry(e.id)}>
                    <RotateCcw aria-hidden /> Try again
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {!upload.busy && (
            <Button variant="ghost" size="xl" className="h-12 self-start" onClick={upload.clearFinished}>
              Clear list
            </Button>
          )}
        </section>
      )}

      <ReviewStack />
      <ManualAddSheet open={manual} onClose={() => setManual(false)} />
    </div>
  );
}
