"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import Sheet from "./Sheet";
import { CategoryIcon } from "./CategoryIcon";
import {
  CATEGORIES,
  CATEGORY_KEYS,
  isCategoryKey,
  type CategoryKey,
} from "@/lib/categories";
import { compressImage } from "@/lib/compress-image";

type AIResult = {
  description: string;
  suggestedCategory: string;
  suggestedSubCategory: string | null;
  detectedAmount: number | null;
};

type ExpenseEvent = {
  id: string;
  name: string;
  isMultiDay: boolean;
  totalDays: number;
};

export default function AddExpenseSheet({
  open,
  onClose,
  event,
  initialDay,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  event: ExpenseEvent;
  initialDay: number | null;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [category, setCategory] = useState<CategoryKey | null>(null);
  const [subCategory, setSubCategory] = useState<string | null>(null);
  const [amountRaw, setAmountRaw] = useState("");
  const [description, setDescription] = useState("");
  const [dayNumber, setDayNumber] = useState(1);

  const [preview, setPreview] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiApplied, setAiApplied] = useState(false);
  const [aiWarning, setAiWarning] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const categoryTouched = useRef(false);
  const requestToken = useRef(0);

  useEffect(() => {
    if (!open) return;

    requestToken.current += 1;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;

    // Estado inicial — se reestablece al abrir la hoja
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreview(null);
    setImageUrl(null);
    setCategory(null);
    setSubCategory(null);
    setAmountRaw("");
    setDescription("");
    setDayNumber(initialDay && initialDay > 0 ? initialDay : 1);
    setUploading(false);
    setAnalyzing(false);
    setAiApplied(false);
    setAiWarning(null);
    setError(null);
    setSaving(false);
    setDragging(false);
    categoryTouched.current = false;
  }, [open, initialDay]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  async function processFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setError("Selecciona una imagen (JPG, PNG o WEBP).");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("La imagen es muy grande (máximo 15 MB).");
      return;
    }

    const token = requestToken.current + 1;
    requestToken.current = token;

    setError(null);
    setAiWarning(null);
    setAiApplied(false);
    setImageUrl(null);
    setUploading(true);
    setAnalyzing(true);

    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const localPreview = URL.createObjectURL(file);
    previewUrlRef.current = localPreview;
    setPreview(localPreview);

    const compressed = await compressImage(file);

    const uploadTask = (async () => {
      try {
        const formData = new FormData();
        formData.append("file", compressed);
        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.error ?? "No se pudo subir la foto.");
        }
        if (token === requestToken.current) setImageUrl(data.url);
      } catch (err) {
        if (token === requestToken.current) {
          setError(
            err instanceof Error ? err.message : "No se pudo subir la foto.",
          );
        }
      } finally {
        if (token === requestToken.current) setUploading(false);
      }
    })();

    const analyzeTask = (async () => {
      try {
        const formData = new FormData();
        formData.append("file", compressed);
        const response = await fetch("/api/analyze-receipt", {
          method: "POST",
          body: formData,
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            data?.error ?? "La IA no pudo analizar la foto.",
          );
        }
        if (token !== requestToken.current) return;

        const result = data as AIResult;
        if (!categoryTouched.current && isCategoryKey(result.suggestedCategory)) {
          setCategory(result.suggestedCategory);
          setSubCategory(
            result.suggestedCategory === "COMBUSTIBLE"
              ? result.suggestedSubCategory
              : null,
          );
        }
        if (result.detectedAmount && result.detectedAmount > 0) {
          setAmountRaw((current) => current || String(result.detectedAmount));
        }
        if (result.description) {
          setDescription((current) => current || result.description);
        }
        setAiApplied(true);
      } catch (err) {
        if (token === requestToken.current) {
          setAiWarning(
            err instanceof Error
              ? err.message
              : "La IA no pudo analizar la foto.",
          );
        }
      } finally {
        if (token === requestToken.current) setAnalyzing(false);
      }
    })();

    await Promise.allSettled([uploadTask, analyzeTask]);
  }

  function removeImage() {
    requestToken.current += 1;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setPreview(null);
    setImageUrl(null);
    setUploading(false);
    setAnalyzing(false);
    setAiApplied(false);
    setAiWarning(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function chooseCategory(key: CategoryKey) {
    categoryTouched.current = true;
    setCategory(key);
    setSubCategory(null);
    setError(null);
  }

  async function handleSubmit(formEvent: React.FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (saving) return;

    if (!category) {
      setError("Selecciona una categoría.");
      return;
    }
    if (CATEGORIES[category].subCategories && !subCategory) {
      setError("Elige Bencina o Petróleo.");
      return;
    }
    const amount = Number(amountRaw);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Ingresa un monto mayor a cero.");
      return;
    }
    if (preview && !imageUrl) {
      setError(
        uploading
          ? "Espera a que termine de subir la foto."
          : "La foto no se pudo subir. Quítala o vuelve a intentarlo.",
      );
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          category,
          subCategory,
          amount,
          dayNumber: event.isMultiDay ? dayNumber : 1,
          aiDescription: description.trim() || null,
          imageUrl,
        }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.error ?? "No se pudo guardar el gasto.");
      }

      onSaved?.();
      onClose();
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el gasto.",
      );
      setSaving(false);
    }
  }

  const formattedAmount = amountRaw
    ? Number(amountRaw).toLocaleString("es-CL")
    : "";
  const meta = category ? CATEGORIES[category] : null;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Nuevo gasto"
      subtitle={event.name}
      size="lg"
      footer={
        <button
          type="submit"
          form="expense-form"
          disabled={saving}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-strong text-base font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <CheckCircle2 className="size-5" />
          )}
          {saving ? "Guardando..." : "Guardar Gasto"}
        </button>
      }
    >
      <form id="expense-form" onSubmit={handleSubmit} className="space-y-6">
        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-medium">Foto de la boleta</p>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted">
              <Sparkles className="size-3 text-brand" />
              La IA completa el gasto
            </span>
          </div>

          {preview ? (
            <div className="overflow-hidden rounded-2xl border border-line bg-black/40">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview}
                  alt="Vista previa de la boleta"
                  className="max-h-52 w-full object-contain"
                />
                <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
                  {analyzing ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-medium text-brand backdrop-blur">
                      <Loader2 className="size-3 animate-spin" />
                      Analizando con IA...
                    </span>
                  ) : aiApplied ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-medium text-money backdrop-blur">
                      <CheckCircle2 className="size-3" />
                      IA aplicada
                    </span>
                  ) : uploading ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
                      <Loader2 className="size-3 animate-spin" />
                      Subiendo...
                    </span>
                  ) : imageUrl ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-medium text-money backdrop-blur">
                      <CheckCircle2 className="size-3" />
                      Foto lista
                    </span>
                  ) : null}
                </div>
                <div className="absolute right-2 top-2 flex gap-1.5">
                  <label
                    aria-label="Sacar otra foto"
                    className="grid size-10 cursor-pointer place-items-center rounded-full bg-black/70 text-white backdrop-blur transition hover:bg-black/90 active:scale-95"
                  >
                    <Camera className="size-4" />
                    <input
                      ref={inputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) processFile(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <label
                    aria-label="Elegir foto de la galería"
                    className="grid size-10 cursor-pointer place-items-center rounded-full bg-black/70 text-white backdrop-blur transition hover:bg-black/90 active:scale-95"
                  >
                    <ImagePlus className="size-4" />
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) processFile(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={removeImage}
                    aria-label="Quitar foto"
                    className="grid size-10 place-items-center rounded-full bg-black/70 text-white backdrop-blur transition hover:bg-black/90 active:scale-95"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) processFile(file);
              }}
              className={`rounded-2xl border-2 border-dashed transition ${
                dragging
                  ? "border-brand bg-brand/10"
                  : "border-line bg-surface-2/40 hover:border-brand/50 hover:bg-surface-2"
              }`}
            >
              <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
                <span className="grid size-12 place-items-center rounded-2xl bg-brand/15 text-brand">
                  <Camera className="size-6" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Foto de la boleta</p>
                  <p className="mt-0.5 text-xs text-muted">
                    La IA lee el total y sugiere la categoría
                  </p>
                  <p className="mt-1 hidden text-[11px] text-muted/80 md:block">
                    También puedes arrastrar una imagen aquí
                  </p>
                </div>
                <div className="flex w-full max-w-xs flex-col gap-2 sm:flex-row sm:justify-center">
                  <label className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-brand/40 bg-brand/10 px-4 text-sm font-semibold text-ink transition hover:bg-brand/20 active:scale-[0.98]">
                    <Camera className="size-4 text-brand" />
                    Sacar foto
                    <input
                      ref={inputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) processFile(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <label className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-2 active:scale-[0.98]">
                    <ImagePlus className="size-4 text-brand" />
                    Elegir de galería
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) processFile(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {aiWarning ? (
            <p className="mt-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
              {aiWarning} Puedes completar el gasto manualmente.
            </p>
          ) : null}
          {aiApplied && !aiWarning ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-money">
              <Sparkles className="size-3.5" />
              Revisa los datos que completó la IA antes de guardar.
            </p>
          ) : null}
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium">Categoría</p>
            <span className="text-[11px] text-muted">Obligatoria</span>
          </div>
          <div className="grid grid-cols-3 gap-2 md:grid-cols-4">
            {CATEGORY_KEYS.map((key) => {
              const item = CATEGORIES[key];
              const selected = category === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => chooseCategory(key)}
                  aria-pressed={selected}
                  style={
                    selected
                      ? {
                          borderColor: item.color,
                          backgroundColor: item.soft,
                          color: item.color,
                        }
                      : undefined
                  }
                  className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border px-1 text-[11px] font-semibold leading-tight transition active:scale-[0.97] ${
                    selected
                      ? "ring-1 ring-inset"
                      : "border-line bg-surface-2 text-muted hover:border-line-soft hover:bg-surface-3 hover:text-ink"
                  }`}
                >
                  <CategoryIcon category={key} className="size-5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {meta?.subCategories ? (
            <div className="mt-2 animate-pop-in rounded-xl border border-amber-400/30 bg-amber-400/10 p-3">
              <p className="text-xs font-medium text-amber-200">
                Tipo de combustible (obligatorio)
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {meta.subCategories.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSubCategory(option)}
                    aria-pressed={subCategory === option}
                    className={`min-h-12 rounded-lg border text-sm font-semibold transition active:scale-[0.98] ${
                      subCategory === option
                        ? "border-amber-400 bg-amber-400/20 text-amber-100"
                        : "border-line bg-surface-2 text-muted hover:text-ink"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {event.isMultiDay ? (
          <section>
            <p className="mb-2 text-sm font-medium">Día del gasto</p>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
              {Array.from({ length: event.totalDays }, (_, index) => index + 1).map(
                (day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setDayNumber(day)}
                    aria-pressed={dayNumber === day}
                    className={`min-h-12 shrink-0 rounded-xl border px-5 text-sm font-semibold transition active:scale-[0.97] ${
                      dayNumber === day
                        ? "border-brand bg-brand/15 text-ink ring-1 ring-brand/40"
                        : "border-line bg-surface-2 text-muted hover:text-ink"
                    }`}
                  >
                    Día {day}
                  </button>
                ),
              )}
            </div>
          </section>
        ) : null}

        <section>
          <label htmlFor="expense-amount" className="mb-2 block text-sm font-medium">
            Valor
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted">
              $
            </span>
            <input
              id="expense-amount"
              inputMode="numeric"
              autoComplete="off"
              value={formattedAmount}
              onChange={(e) => {
                const digits = e.target.value
                  .replace(/\D/g, "")
                  .replace(/^0+(?=\d)/, "")
                  .slice(0, 9);
                setAmountRaw(digits);
              }}
              placeholder="0"
              className="min-h-[64px] w-full rounded-2xl border border-line bg-surface-2 pl-11 pr-4 text-3xl font-bold tracking-tight tabular-nums text-ink outline-none transition placeholder:text-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/30"
            />
          </div>
          <p className="mt-1.5 text-right text-[11px] text-muted">
            Pesos chilenos · sin decimales
          </p>
        </section>

        <section>
          <label
            htmlFor="expense-description"
            className="mb-2 flex items-center justify-between text-sm font-medium"
          >
            <span>
              Descripción{" "}
              <span className="font-normal text-muted">(opcional)</span>
            </span>
            {aiApplied ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-brand">
                <Sparkles className="size-3" />
                IA
              </span>
            ) : null}
          </label>
          <textarea
            id="expense-description"
            rows={2}
            maxLength={300}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ej: 2 aguas minerales, 3 sándwiches"
            className="w-full resize-none rounded-xl border border-line bg-surface-2 px-4 py-3 text-base text-ink outline-none transition placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/30 md:text-sm"
          />
        </section>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {error}
          </p>
        ) : null}
      </form>
    </Sheet>
  );
}
