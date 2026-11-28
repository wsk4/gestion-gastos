"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CalendarRange,
  Loader2,
  Minus,
  Plus,
} from "lucide-react";
import Sheet from "./Sheet";

export default function NewEventSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [isMultiDay, setIsMultiDay] = useState(false);
  const [days, setDays] = useState(2);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setName("");
    setIsMultiDay(false);
    setDays(2);
    setError(null);
    setSaving(false);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Escribe el nombre o lugar del evento.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          isMultiDay,
          totalDays: isMultiDay ? days : 1,
        }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.error ?? "No se pudo crear el evento.");
      }

      resetForm();
      onClose();
      router.push(`/events/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo crear el evento.",
      );
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={() => {
        resetForm();
        onClose();
      }}
      title="Nuevo evento"
      subtitle="Solo necesitas el nombre y la duración."
      footer={
        <button
          type="submit"
          form="new-event-form"
          disabled={saving || name.trim().length < 2}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-strong text-base font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <Plus className="size-5" />
          )}
          {saving ? "Creando..." : "Crear evento"}
        </button>
      }
    >
      <form id="new-event-form" onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label
            htmlFor="event-name"
            className="mb-2 block text-sm font-medium text-ink"
          >
            Nombre o lugar del evento
          </label>
          <input
            id="event-name"
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ej: Matrimonio Peñaflor"
            maxLength={120}
            className="min-h-12 w-full rounded-xl border border-line bg-surface-2 px-4 text-base text-ink outline-none transition placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/30"
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-ink">Duración</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIsMultiDay(false)}
              aria-pressed={!isMultiDay}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border text-sm font-semibold transition active:scale-[0.98] ${
                !isMultiDay
                  ? "border-brand bg-brand/15 text-ink ring-1 ring-brand/50"
                  : "border-line bg-surface-2 text-muted hover:border-line-soft hover:text-ink"
              }`}
            >
              <CalendarDays className="size-5" />
              1 Día
            </button>
            <button
              type="button"
              onClick={() => setIsMultiDay(true)}
              aria-pressed={isMultiDay}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border text-sm font-semibold transition active:scale-[0.98] ${
                isMultiDay
                  ? "border-brand bg-brand/15 text-ink ring-1 ring-brand/50"
                  : "border-line bg-surface-2 text-muted hover:border-line-soft hover:text-ink"
              }`}
            >
              <CalendarRange className="size-5" />
              Varios Días
            </button>
          </div>
        </div>

        {isMultiDay ? (
          <div className="animate-pop-in rounded-2xl border border-line bg-surface-2 p-4">
            <p className="text-center text-sm font-medium text-muted">
              Cantidad de días
            </p>
            <div className="mt-3 flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => setDays((value) => Math.max(2, value - 1))}
                disabled={days <= 2}
                aria-label="Quitar un día"
                className="grid size-12 place-items-center rounded-xl border border-line bg-surface-3 text-ink transition hover:bg-surface disabled:opacity-30 active:scale-95"
              >
                <Minus className="size-5" />
              </button>
              <span
                aria-live="polite"
                className="min-w-16 text-center text-3xl font-bold tabular-nums"
              >
                {days}
              </span>
              <button
                type="button"
                onClick={() => setDays((value) => Math.min(30, value + 1))}
                disabled={days >= 30}
                aria-label="Agregar un día"
                className="grid size-12 place-items-center rounded-xl border border-line bg-surface-3 text-ink transition hover:bg-surface disabled:opacity-30 active:scale-95"
              >
                <Plus className="size-5" />
              </button>
            </div>
            <p className="mt-3 text-center text-xs text-muted">
              Podrás registrar gastos por cada día.
            </p>
          </div>
        ) : null}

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
