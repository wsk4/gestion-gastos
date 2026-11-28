"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg";
};

export default function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
}: SheetProps) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <button
        type="button"
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm animate-fade-in"
        tabIndex={-1}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-[0_-20px_60px_rgba(0,0,0,0.6)] animate-sheet-up md:max-h-[86dvh] md:rounded-3xl md:animate-modal-in md:shadow-2xl ${
          size === "lg" ? "md:max-w-2xl" : "md:max-w-lg"
        }`}
      >
        <div className="shrink-0 border-b border-line-soft px-5 pb-4 pt-3 md:px-6 md:pt-5">
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/15 md:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold tracking-tight md:text-xl">
                {title}
              </h2>
              {subtitle ? (
                <p className="mt-0.5 text-sm text-muted">{subtitle}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-2 text-muted transition hover:bg-surface-3 hover:text-ink active:scale-95"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 md:px-6">
          {children}
        </div>

        {footer ? (
          <div className="shrink-0 border-t border-line-soft bg-surface/95 px-5 pb-[calc(env(safe-area-inset-bottom)+0.9rem)] pt-3 md:px-6 md:pb-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
