import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { categoryLabel } from "@/lib/categories";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

function csvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const event = await prisma.event.findUnique({
      where: { id },
      include: { expenses: { orderBy: { createdAt: "asc" } } },
    });

    if (!event) {
      return NextResponse.json(
        { error: "Evento no encontrado." },
        { status: 404 },
      );
    }

    const rows: (string | number)[][] = [
      ["Fecha", "Día", "Categoría", "Subcategoría", "Descripción", "Monto CLP", "Foto"],
      ...event.expenses.map((expense) => [
        formatDate(expense.createdAt),
        expense.dayNumber,
        categoryLabel(expense.category),
        expense.subCategory ?? "",
        expense.aiDescription ?? "",
        expense.amount,
        expense.imageUrl ?? "",
      ]),
    ];

    const total = event.expenses.reduce((sum, expense) => sum + expense.amount, 0);
    rows.push([]);
    rows.push(["TOTAL", "", "", "", "", total, ""]);

    const csv = `\uFEFF${rows
      .map((row) => row.map(csvCell).join(";"))
      .join("\r\n")}`;

    const safeName =
      event.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .toLowerCase() || "evento";

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="gastos-${safeName}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/events/[id]/export", error);
    return NextResponse.json(
      { error: "No se pudo exportar el evento." },
      { status: 500 },
    );
  }
}
