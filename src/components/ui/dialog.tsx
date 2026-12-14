"use client";

import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from ".";

type Layout = "center" | "wide" | "right" | "bottom";

/**
 * Modal with focus trap, Escape and focus return. `wide` hides the title for callers that show their own heading;
 * `right` leaves scrolling and footer layout to the children.
 */
export function Dialog({ open, onOpenChange, title, description, leading, layout = "center", style, children }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: ReactNode; description?: ReactNode; leading?: ReactNode;
  layout?: Layout; style?: CSSProperties; children: ReactNode;
}) {
  const close = (
    <D.Close className={cn("grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-subtle hover:text-ink", layout === "wide" && "absolute right-3 top-3 z-10 bg-surface/90 shadow-xs")} aria-label="Close">
      <X aria-hidden className="size-4" />
    </D.Close>
  );
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-ink/50 animate-fade-in motion-reduce:animate-none" />
        <D.Content style={style} {...(description ? {} : { "aria-describedby": undefined })}
          className={cn("fixed z-50 bg-surface text-ink shadow-xl focus-visible:outline-none motion-reduce:animate-none", CONTENT[layout])}>
          {layout === "wide" ? <><D.Title className="sr-only">{title}</D.Title>{close}</> : (
            <div className={cn("flex items-start gap-3", layout === "right" ? "border-b border-line px-5 py-4" : "mb-4")}>
              {leading}
              <div className="min-w-0 flex-1">
                <D.Title className={cn("font-semibold", layout === "right" ? "text-lg leading-8" : "text-lg leading-7")}>{title}</D.Title>
                {description && <D.Description className="mt-0.5 text-sm text-muted">{description}</D.Description>}
              </div>
              {close}
            </div>
          )}
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

const CONTENT: Record<Layout, string> = {
  center: "left-1/2 top-1/2 max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl p-5 animate-pop-in sm:p-6",
  wide: "left-1/2 top-1/2 max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl animate-pop-in",
  right: "inset-y-0 right-0 flex h-full w-full max-w-md flex-col animate-sheet-right",
  bottom: "inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] animate-sheet-up",
};
