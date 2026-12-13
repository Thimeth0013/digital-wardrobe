"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "./spinner";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** Second step before anything is deleted for good. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  pending,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  pending?: boolean;
  error?: string;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="w-[calc(100%-2rem)] gap-5 rounded-[28px] bg-card p-6 ring-0 data-[size=default]:max-w-sm">
        <div className="flex flex-col gap-2">
          <AlertDialogTitle className="text-xl leading-tight font-semibold">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-base text-muted-foreground">{description}</AlertDialogDescription>
        </div>
        {error && <p role="alert" className="text-base text-destructive">{error}</p>}
        <div className="flex flex-col gap-2">
          <Button size="xl" variant="destructive" disabled={pending} onClick={onConfirm}>
            {pending ? (
              <>
                <Spinner /> Deleting
              </>
            ) : (
              confirmLabel
            )}
          </Button>
          <Button size="xl" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
