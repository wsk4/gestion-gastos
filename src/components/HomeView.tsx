"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Plus,
  Sparkles,
  Wallet,
} from "lucide-react";
import { formatCLP, formatDate, formatDayPill } from "@/lib/format";
import type { EventSummary } from "@/lib/types";
import NewEventSheet from "./NewEventSheet";

type Tab = "ACTIVE" | "COMPLETED";

export default function HomeView({ events }: { events: EventSummary[] }) {
  const [tab, setTab] = useState<Tab>("ACTIVE");
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeCount = events.filter((event) => event.status === "ACTIVE").length;
  const completedCount = events.filter(
    (event) => event.status === "COMPLETED",
  ).length;
  const visible = events.filter((event) => event.status === tab);
  const visibleTotal = visible.reduce((sum, event) => sum + event.total, 0);

  return (
    <div className="min-h-dvh pb-safe-lg md:pb-12">
      <header className="sticky top-0 z-30 border-b border-line-soft bg-bg/85 backdrop-blur-xl">
        <div className="pt-safe">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 md:px-6 md:py-4">
            <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-strong to-cyan shadow-lg shadow-brand/25 md:size-11">
              <CalendarRange className="size-5 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold leading-tight md:text-lg">
                Gastos Eventos
              </p>
              <p className="hidden text-xs text-muted md:block">
                Producción de eventos · registro operativo
              </p>
            </div>

            <div className="hidden items-center gap-3 md:flex">
              <Tabs
                tab={tab}
                onChange={setTab}
                activeCount={activeCount}
                completedCount={completedCount}
              />
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-strong px-5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand active:scale-[0.98]"
              >
                <Plus className="size-4" />
                Nuevo Evento
              </button>
            </div>
          </div>

          <div className="px-4 pb-3 md:hidden">
            <Tabs
              tab={tab}
              onChange={setTab}
              activeCount={activeCount}
              completedCount={completedCount}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 md:px-6 md:py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 md:mb-6">
          <div className="flex items-center gap-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5">
              <CalendarDays className="size-3.5" />
              {visible.length} evento{visible.length === 1 ? "" : "s"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 font-semibold text-ink">
              <Wallet className="size-3.5 text-money" />
              {formatCLP(visibleTotal)}
            </span>
          </div>
          <p className="text-xs text-muted">
            {tab === "ACTIVE"
              ? "Toca un evento para registrar gastos."
              : "Eventos cerrados y rendidos."}
          </p>
        </div>

        {visible.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line bg-surface/50 px-6 py-16 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-surface-2 text-muted">
              {tab === "ACTIVE" ? (
                <Sparkles className="size-6" />
              ) : (
                <CheckCircle2 className="size-6" />
              )}
            </div>
            <h2 className="mt-4 text-lg font-semibold">
              {tab === "ACTIVE"
                ? "Aún no hay eventos activos"
                : "Todavía no hay eventos finalizados"}
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
              {tab === "ACTIVE"
                ? "Crea el primer evento para empezar a registrar combustible, comidas y otros gastos."
                : "Cuando marques un evento como finalizado aparecerá aquí con su rendición."}
            </p>
            {tab === "ACTIVE" ? (
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-strong px-5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand active:scale-[0.98]"
              >
                <Plus className="size-4" />
                Crear evento
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {visible.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 px-4 pt-3 pb-safe backdrop-blur-xl md:hidden">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-strong text-base font-semibold text-white shadow-lg shadow-brand/30 transition hover:bg-brand active:scale-[0.98]"
        >
          <Plus className="size-5" />
          Nuevo Evento
        </button>
      </div>

      <NewEventSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function Tabs({
  tab,
  onChange,
  activeCount,
  completedCount,
}: {
  tab: Tab;
  onChange: (tab: Tab) => void;
  activeCount: number;
  completedCount: number;
}) {
  const options: { key: Tab; label: string; count: number }[] = [
    { key: "ACTIVE", label: "Activos", count: activeCount },
    { key: "COMPLETED", label: "Finalizados", count: completedCount },
  ];

  return (
    <div
      role="tablist"
      aria-label="Filtrar eventos"
      className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-1 md:w-64"
    >
      {options.map((option) => {
        const selected = tab === option.key;
        return (
          <button
            key={option.key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.key)}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition active:scale-[0.98] ${
              selected
                ? "bg-brand-strong text-white shadow-md shadow-brand/20"
                : "text-muted hover:bg-surface-2 hover:text-ink"
            }`}
          >
            {option.label}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                selected ? "bg-white/20" : "bg-surface-3 text-muted"
              }`}
            >
              {option.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function EventCard({ event }: { event: EventSummary }) {
  return (
    <Link
      href={`/events/${event.id}`}
      className="group relative flex flex-col rounded-2xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-brand/50 hover:bg-surface-2 active:scale-[0.99] md:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold tracking-tight md:text-lg">
            {event.name}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <CalendarDays className="size-3.5" />
            {formatDate(event.startDate)}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-muted">
            {formatDayPill(event.isMultiDay, event.totalDays)}
          </span>
          {event.status === "COMPLETED" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-money/10 px-2 py-0.5 text-[10px] font-semibold text-money">
              <CheckCircle2 className="size-3" />
              Finalizado
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
            Total gastado
          </p>
          <p className="mt-0.5 truncate text-2xl font-bold tracking-tight tabular-nums md:text-3xl">
            {formatCLP(event.total)}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <span className="text-[11px] text-muted">
            {event.expenseCount} gasto{event.expenseCount === 1 ? "" : "s"}
          </span>
          <span className="grid size-9 place-items-center rounded-full bg-surface-2 text-muted transition group-hover:bg-brand-strong group-hover:text-white">
            <ArrowUpRight className="size-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
