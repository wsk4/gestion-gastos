"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Download,
  ImageIcon,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  ZoomIn,
} from "lucide-react";
import { CATEGORIES, CATEGORY_KEYS, categoryLabel } from "@/lib/categories";
import {
  formatCLP,
  formatDate,
  formatDateTime,
  formatDayPill,
} from "@/lib/format";
import type { EventDetail, ExpenseDTO } from "@/lib/types";
import { CategoryTile } from "./CategoryIcon";
import AddExpenseSheet from "./AddExpenseSheet";
import ImageViewer from "./ImageViewer";

type Notice = {
  type: "ok" | "error";
  text: string;
  undo?: ExpenseDTO;
};

export default function EventDetailView({ event }: { event: EventDetail }) {
  const router = useRouter();
  const [dayFilter, setDayFilter] = useState<number | null>(null);
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [viewerImage, setViewerImage] = useState<string | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  const total = event.expenses.reduce((sum, expense) => sum + expense.amount, 0);

  const byCategory = CATEGORY_KEYS.map((key) => {
    const items = event.expenses.filter((expense) => expense.category === key);
    return {
      key,
      count: items.length,
      total: items.reduce((sum, expense) => sum + expense.amount, 0),
    };
  })
    .filter((item) => item.count > 0)
    .sort((a, b) => b.total - a.total);

  const filteredExpenses = dayFilter
    ? event.expenses.filter((expense) => expense.dayNumber === dayFilter)
    : event.expenses;
  const filteredTotal = filteredExpenses.reduce(
    (sum, expense) => sum + expense.amount,
    0,
  );

  const dayTotals = new Map<number, number>();
  for (const expense of event.expenses) {
    dayTotals.set(
      expense.dayNumber,
      (dayTotals.get(expense.dayNumber) ?? 0) + expense.amount,
    );
  }

  async function toggleStatus() {
    if (statusSaving) return;
    const nextStatus = event.status === "ACTIVE" ? "COMPLETED" : "ACTIVE";
    setStatusSaving(true);
    try {
      const response = await fetch(`/api/events/${event.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error ?? "No se pudo actualizar el evento.");
      }
      setNotice({
        type: "ok",
        text:
          nextStatus === "COMPLETED"
            ? "Evento marcado como finalizado."
            : "Evento reactivado.",
      });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "No se pudo actualizar el evento.",
      });
    } finally {
      setStatusSaving(false);
    }
  }

  async function deleteExpense(id: string) {
    if (deletingId) return;
    const expense = event.expenses.find((item) => item.id === id);
    setDeletingId(id);
    try {
      const response = await fetch(`/api/expenses/${id}`, { method: "DELETE" });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error ?? "No se pudo eliminar el gasto.");
      }
      setConfirmId(null);
      setNotice({
        type: "ok",
        text: "Gasto eliminado.",
        undo: expense ?? undefined,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err instanceof Error ? err.message : "No se pudo eliminar el gasto.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  async function undoDelete() {
    if (!notice?.undo) return;
    const expense = notice.undo;
    setNotice(null);
    try {
      const response = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          category: expense.category,
          subCategory: expense.subCategory,
          amount: expense.amount,
          dayNumber: expense.dayNumber,
          aiDescription: expense.aiDescription,
          imageUrl: expense.imageUrl,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error ?? "No se pudo restaurar el gasto.");
      }
      setNotice({ type: "ok", text: "Gasto restaurado." });
      router.refresh();
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err instanceof Error ? err.message : "No se pudo restaurar el gasto.",
      });
    }
  }

  const statusToggleLabel =
    event.status === "ACTIVE" ? "Finalizar" : "Reactivar";

  return (
    <div className="min-h-dvh pb-safe-lg md:pb-12">
      <header className="sticky top-0 z-30 border-b border-line-soft bg-bg/85 backdrop-blur-xl">
        <div className="pt-safe">
          <div className="mx-auto flex max-w-6xl items-center gap-2.5 px-4 py-3 md:gap-3 md:px-6 md:py-4">
            <Link
              href="/"
              aria-label="Volver a eventos"
              className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-muted transition hover:bg-surface-2 hover:text-ink active:scale-95"
            >
              <ArrowLeft className="size-5" />
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight md:text-xl">
                  {event.name}
                </h1>
                <span
                  className={`hidden shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold sm:inline-flex ${
                    event.status === "ACTIVE"
                      ? "bg-money/10 text-money"
                      : "bg-surface-3 text-muted"
                  }`}
                >
                  {event.status === "ACTIVE" ? "Activo" : "Finalizado"}
                </span>
              </div>
              <p className="truncate text-[11px] text-muted md:text-xs">
                {formatDate(event.startDate)} ·{" "}
                {formatDayPill(event.isMultiDay, event.totalDays)}
              </p>
            </div>

            <button
              type="button"
              onClick={toggleStatus}
              disabled={statusSaving}
              aria-label={statusToggleLabel}
              title={statusToggleLabel}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-muted transition hover:bg-surface-2 hover:text-ink active:scale-95 disabled:opacity-50 md:hidden"
            >
              {statusSaving ? (
                <Loader2 className="size-5 animate-spin" />
              ) : event.status === "ACTIVE" ? (
                <CheckCircle2 className="size-5" />
              ) : (
                <RotateCcw className="size-5" />
              )}
            </button>

            <div className="hidden items-center gap-2 md:flex">
              <a
                href={`/api/events/${event.id}/export`}
                download
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-2 active:scale-[0.98]"
              >
                <Download className="size-4" />
                Exportar CSV
              </a>
              <button
                type="button"
                onClick={toggleStatus}
                disabled={statusSaving}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-2 active:scale-[0.98] disabled:opacity-50"
              >
                {statusSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : event.status === "ACTIVE" ? (
                  <CheckCircle2 className="size-4" />
                ) : (
                  <RotateCcw className="size-4" />
                )}
                {statusToggleLabel}
              </button>
              <button
                type="button"
                onClick={() => setExpenseSheetOpen(true)}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-strong px-5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand active:scale-[0.98]"
              >
                <Plus className="size-4" />
                Agregar Gasto
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 md:px-6 md:py-8">
        <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
          <aside className="min-w-0 lg:col-span-4">
            <div className="rounded-3xl border border-line bg-surface p-5 md:p-6 lg:sticky lg:top-28">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                Total general gastado
              </p>
              <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums md:text-[42px]">
                {formatCLP(total)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1">
                  <CalendarDays className="size-3" />
                  {formatDate(event.startDate)}
                </span>
                <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1">
                  {formatDayPill(event.isMultiDay, event.totalDays)}
                </span>
                <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1">
                  {event.expenses.length} gasto
                  {event.expenses.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="mt-5 border-t border-line-soft pt-4">
                <p className="mb-3 text-xs font-semibold text-muted">
                  Desglose por categoría
                </p>

                {byCategory.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-xs text-muted">
                    Sin gastos registrados todavía.
                  </p>
                ) : (
                  <>
                    <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 md:hidden">
                      {byCategory.map((item) => (
                        <div
                          key={item.key}
                          className="min-w-[136px] shrink-0 rounded-xl border border-line bg-surface-2 p-3"
                        >
                          <div className="flex items-center gap-2">
                            <CategoryTile
                              category={item.key}
                              className="size-7 rounded-lg"
                              iconClassName="size-3.5"
                            />
                            <span className="truncate text-[11px] text-muted">
                              {CATEGORIES[item.key].label}
                            </span>
                          </div>
                          <p className="mt-2 text-sm font-bold tabular-nums">
                            {formatCLP(item.total)}
                          </p>
                          <p className="text-[10px] text-muted">
                            {item.count} gasto{item.count === 1 ? "" : "s"}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="hidden space-y-2 md:block">
                      {byCategory.map((item) => {
                        const percent =
                          total > 0 ? Math.round((item.total / total) * 100) : 0;
                        return (
                          <div
                            key={item.key}
                            className="flex items-center gap-3 rounded-xl border border-line/60 bg-surface-2/60 px-2.5 py-2"
                          >
                            <CategoryTile
                              category={item.key}
                              className="size-9 rounded-xl"
                              iconClassName="size-4"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="truncate text-xs text-muted">
                                  {CATEGORIES[item.key].label}
                                </span>
                                <span className="shrink-0 text-xs font-semibold tabular-nums">
                                  {formatCLP(item.total)}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${percent}%`,
                                    backgroundColor:
                                      CATEGORIES[item.key].color,
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          </aside>

          <section className="min-w-0 lg:col-span-8">
            {event.isMultiDay ? (
              <div className="mb-4 rounded-2xl border border-line bg-surface p-3.5 md:p-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-muted">
                    Filtrar por día
                  </p>
                  <p className="text-sm font-semibold tabular-nums">
                    <span className="mr-1.5 text-xs font-normal text-muted">
                      {dayFilter ? `Día ${dayFilter}` : "Todos"}
                    </span>
                    {formatCLP(filteredTotal)}
                  </p>
                </div>
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => setDayFilter(null)}
                    aria-pressed={dayFilter === null}
                    className={`min-h-11 shrink-0 rounded-xl border px-4 text-sm font-semibold transition active:scale-[0.97] ${
                      dayFilter === null
                        ? "border-brand bg-brand/15 text-ink ring-1 ring-brand/40"
                        : "border-line bg-surface-2 text-muted hover:text-ink"
                    }`}
                  >
                    Todos
                  </button>
                  {Array.from(
                    { length: event.totalDays },
                    (_, index) => index + 1,
                  ).map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setDayFilter(day)}
                      aria-pressed={dayFilter === day}
                      className={`flex min-h-11 shrink-0 flex-col items-center rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition active:scale-[0.97] ${
                        dayFilter === day
                          ? "border-brand bg-brand/15 text-ink ring-1 ring-brand/40"
                          : "border-line bg-surface-2 text-muted hover:text-ink"
                      }`}
                    >
                      <span>Día {day}</span>
                      <span className="text-[10px] font-normal tabular-nums opacity-80">
                        {formatCLP(dayTotals.get(day) ?? 0)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mb-3 flex items-end justify-between gap-2">
              <h2 className="text-sm font-semibold">
                Gastos{" "}
                <span className="ml-1 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-muted">
                  {filteredExpenses.length}
                </span>
              </h2>
              <p className="text-xs text-muted">
                Subtotal {formatCLP(filteredTotal)}
              </p>
            </div>

            {filteredExpenses.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-line bg-surface/50 px-5 py-12 text-center">
                <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2 text-muted">
                  <ImageIcon className="size-5" />
                </div>
                <h3 className="mt-3 text-base font-semibold">
                  {dayFilter
                    ? `Sin gastos en el Día ${dayFilter}`
                    : "Aún no hay gastos"}
                </h3>
                <p className="mx-auto mt-1 max-w-xs text-sm text-muted">
                  {dayFilter
                    ? "Agrega un gasto para este día o cambia el filtro."
                    : "Registra la primera boleta con foto y la IA completa los datos."}
                </p>
                <button
                  type="button"
                  onClick={() => setExpenseSheetOpen(true)}
                  className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-strong px-5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand active:scale-[0.98]"
                >
                  <Plus className="size-4" />
                  Agregar gasto
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredExpenses.map((expense) => (
                  <ExpenseRow
                    key={expense.id}
                    expense={expense}
                    isMultiDay={event.isMultiDay}
                    confirming={confirmId === expense.id}
                    deleting={deletingId === expense.id}
                    onView={() =>
                      expense.imageUrl && setViewerImage(expense.imageUrl)
                    }
                    onAskDelete={() => setConfirmId(expense.id)}
                    onCancelDelete={() => setConfirmId(null)}
                    onConfirmDelete={() => deleteExpense(expense.id)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 px-4 pt-3 pb-safe backdrop-blur-xl md:hidden">
        <div className="flex gap-2">
          <a
            href={`/api/events/${event.id}/export`}
            download
            aria-label="Exportar CSV"
            className="grid min-h-[52px] w-14 shrink-0 place-items-center rounded-2xl border border-line bg-surface text-muted transition hover:text-ink active:scale-95"
          >
            <Download className="size-5" />
          </a>
          <button
            type="button"
            onClick={() => setExpenseSheetOpen(true)}
            className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-strong text-base font-semibold text-white shadow-lg shadow-brand/30 transition hover:bg-brand active:scale-[0.98]"
          >
            <Plus className="size-5" />
            Agregar Gasto
          </button>
        </div>
      </div>

      {notice ? (
        <div
          role="status"
          className={`fixed bottom-24 left-1/2 z-[45] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-xl border px-4 py-2.5 text-sm font-medium shadow-xl backdrop-blur animate-pop-in md:bottom-8 ${
            notice.type === "ok"
              ? "border-money/30 bg-[#0c2a22]/95 text-money"
              : "border-rose-500/30 bg-[#2a0f16]/95 text-rose-200"
          }`}
        >
          <span>{notice.text}</span>
          {notice.undo ? (
            <button
              type="button"
              onClick={undoDelete}
              className="min-h-8 rounded-lg border border-money/40 px-2.5 text-xs font-bold text-money transition hover:bg-money/15 active:scale-95"
            >
              Deshacer
            </button>
          ) : null}
        </div>
      ) : null}

      <AddExpenseSheet
        open={expenseSheetOpen}
        onClose={() => setExpenseSheetOpen(false)}
        event={{
          id: event.id,
          name: event.name,
          isMultiDay: event.isMultiDay,
          totalDays: event.totalDays,
        }}
        initialDay={dayFilter}
        onSaved={() => setNotice({ type: "ok", text: "Gasto guardado." })}
      />

      <ImageViewer
        src={viewerImage}
        onClose={() => setViewerImage(null)}
        alt="Boleta del gasto"
      />
    </div>
  );
}

function ExpenseRow({
  expense,
  isMultiDay,
  confirming,
  deleting,
  onView,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  expense: ExpenseDTO;
  isMultiDay: boolean;
  confirming: boolean;
  deleting: boolean;
  onView: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}) {
  return (
    <article className="rounded-2xl border border-line bg-surface p-3.5 transition hover:border-line-soft md:p-4">
      <div className="flex items-start gap-3">
        <CategoryTile
          category={expense.category}
          className="size-11 rounded-xl"
          iconClassName="size-5"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {categoryLabel(expense.category)}
                {expense.subCategory ? (
                  <span className="font-normal text-muted">
                    {" "}
                    · {expense.subCategory}
                  </span>
                ) : null}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                {formatDateTime(expense.createdAt)}
                {isMultiDay ? ` · Día ${expense.dayNumber}` : ""}
              </p>
            </div>
            <p className="shrink-0 text-base font-bold tracking-tight tabular-nums md:text-lg">
              {formatCLP(expense.amount)}
            </p>
          </div>

          {expense.aiDescription ? (
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
              <Sparkles className="mt-0.5 size-3.5 shrink-0 text-brand" />
              <span className="line-clamp-2">{expense.aiDescription}</span>
            </p>
          ) : null}

          <div className="mt-3 flex items-end justify-between gap-3">
            {expense.imageUrl ? (
              <button
                type="button"
                onClick={onView}
                aria-label="Ver boleta"
                className="group relative size-16 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-2 md:size-20"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={expense.imageUrl}
                  alt={`Boleta de ${categoryLabel(expense.category)}`}
                  className="size-full object-cover transition group-hover:scale-105"
                />
                <span className="absolute inset-0 grid place-items-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                  <ZoomIn className="size-4" />
                </span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-muted/70">
                <ImageIcon className="size-3.5" />
                Sin boleta
              </span>
            )}

            {confirming ? (
              <div className="flex items-center gap-2 animate-pop-in">
                <span className="text-[11px] text-muted">¿Eliminar?</span>
                <button
                  type="button"
                  onClick={onCancelDelete}
                  disabled={deleting}
                  className="min-h-10 rounded-lg border border-line bg-surface-2 px-3 text-xs font-semibold text-muted transition hover:text-ink active:scale-95 disabled:opacity-50"
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={onConfirmDelete}
                  disabled={deleting}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 active:scale-95 disabled:opacity-50"
                >
                  {deleting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                  Sí, eliminar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onAskDelete}
                aria-label="Eliminar gasto"
                className="grid size-10 place-items-center rounded-lg text-muted transition hover:bg-rose-500/10 hover:text-rose-300 active:scale-95"
              >
                <Trash2 className="size-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
