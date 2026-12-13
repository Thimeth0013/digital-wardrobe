"use client";

import { AlertCircle, Camera, CheckCircle2, Clock, PenLine, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { usePhotoUpload, type UploadEntry } from "@/hooks/use-photo-upload";
import { ManualAddSheet } from "./manual-add-sheet";
import { ReviewStack } from "./review-stack";
import { IndeterminateBar, Spinner } from "./spinner";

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
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h1 className="font-script text-[2.6rem] leading-[1.05] font-normal tracking-normal">Add clothes</h1>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            if (e.target.files?.length) upload.addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex min-h-28 items-center gap-4 rounded-[28px] bg-primary p-5 text-left text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-foreground/30"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-foreground text-primary">
            <Camera className="size-5" aria-hidden />
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-xl font-semibold">Choose photos</span>
            <span className="text-base text-primary-foreground/70">The AI finds each piece.</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setManual(true)}
          className="flex min-h-28 items-center gap-4 rounded-[28px] bg-card p-5 text-left outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary">
            <PenLine className="size-5" aria-hidden />
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-xl font-semibold">Add by hand</span>
            <span className="text-base text-muted-foreground">Answer a few questions.</span>
          </span>
        </button>
      </div>

      {upload.entries.length > 0 && (
        <section aria-label="Uploads" className="flex flex-col gap-2">
          <ul className="flex flex-col gap-2">
            {upload.entries.map((e) => (
              <li
                key={e.id}
                className="flex min-h-16 animate-in items-start gap-3 rounded-[20px] bg-card px-4 py-3 duration-300 fade-in slide-in-from-bottom-2"
              >
                <StatusIcon status={e.status} />
                <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1.5">
                  <span className="truncate text-sm text-muted-foreground">{e.file.name}</span>
                  <span className="text-base leading-snug font-medium">
                    {e.status === "done"
                      ? `Found ${e.found} ${e.found === 1 ? "piece" : "pieces"}`
                      : (e.message ?? STATUS_TEXT[e.status])}
                  </span>
                  {(e.status === "preparing" || e.status === "finding") && <IndeterminateBar />}
                  {/* Out of AI for today: retrying can't help, adding by hand can. */}
                  {e.status === "empty" && e.reason === "ai_quota" && (
                    <Button variant="outline" className="h-12 self-start rounded-full px-5 text-base" onClick={() => setManual(true)}>
                      <PenLine aria-hidden /> Add by hand
                    </Button>
                  )}
                </div>
                {(e.status === "failed" || (e.status === "empty" && e.reason !== "ai_quota")) && (
                  <button
                    type="button"
                    aria-label={`Try again: ${e.file.name}`}
                    onClick={() => upload.retry(e.id)}
                    className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
                  >
                    <RotateCcw className="size-5" aria-hidden />
                  </button>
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

function StatusIcon({ status }: { status: UploadEntry["status"] }) {
  const box = "flex size-9 shrink-0 items-center justify-center rounded-full";
  switch (status) {
    case "waiting":
      return (
        <span className={`${box} bg-secondary text-muted-foreground`}>
          <Clock className="size-4" aria-hidden />
        </span>
      );
    case "preparing":
    case "finding":
      return (
        <span className={`${box} bg-secondary`}>
          <Spinner className="size-4" />
        </span>
      );
    case "done":
      return (
        <span className={`${box} animate-in bg-primary text-primary-foreground duration-300 zoom-in-50`}>
          <CheckCircle2 className="size-5" aria-hidden />
        </span>
      );
    default:
      return (
        <span className={`${box} animate-in bg-destructive/10 text-destructive duration-300 zoom-in-50`}>
          <AlertCircle className="size-5" aria-hidden />
        </span>
      );
  }
}
