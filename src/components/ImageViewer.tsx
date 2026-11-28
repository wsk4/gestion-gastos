"use client";

import { useEffect, useState } from "react";
import { X, ZoomIn, ZoomOut } from "lucide-react";

export default function ImageViewer({
  src,
  alt = "Boleta",
  onClose,
}: {
  src: string | null;
  alt?: string;
  onClose: () => void;
}) {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!src) return;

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
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-black animate-fade-in">
      <div className="flex items-center justify-between px-3 pb-2 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <p className="text-xs font-medium text-white/60">{alt}</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setZoomed((value) => !value)}
            aria-label={zoomed ? "Alejar" : "Acercar"}
            className="grid size-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            {zoomed ? (
              <ZoomOut className="size-5" />
            ) : (
              <ZoomIn className="size-5" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar visor"
            className="grid size-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>

      <div
        className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]"
        onClick={() => setZoomed((value) => !value)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className={`rounded-lg object-contain transition-all duration-200 ${
            zoomed
              ? "w-[200%] max-w-none cursor-zoom-out md:w-[160%]"
              : "max-h-full max-w-full cursor-zoom-in"
          }`}
        />
      </div>
    </div>
  );
}
