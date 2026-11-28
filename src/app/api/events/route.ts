import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const status = request.nextUrl.searchParams.get("status");
    const events = await prisma.event.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: "desc" },
      include: { expenses: { select: { amount: true } } },
    });

    return NextResponse.json(
      events.map((event) => ({
        id: event.id,
        name: event.name,
        isMultiDay: event.isMultiDay,
        totalDays: event.totalDays,
        startDate: event.startDate,
        status: event.status,
        createdAt: event.createdAt,
        total: event.expenses.reduce((sum, expense) => sum + expense.amount, 0),
        expenseCount: event.expenses.length,
      })),
    );
  } catch (error) {
    console.error("GET /api/events", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los eventos." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const isMultiDay = body?.isMultiDay === true;
    const requestedDays = Number(body?.totalDays);

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Escribe un nombre de al menos 2 caracteres." },
        { status: 400 },
      );
    }
    if (name.length > 120) {
      return NextResponse.json(
        { error: "El nombre es demasiado largo (máximo 120)." },
        { status: 400 },
      );
    }

    const totalDays = isMultiDay
      ? Math.min(30, Math.max(2, Number.isFinite(requestedDays) ? Math.round(requestedDays) : 2))
      : 1;

    const event = await prisma.event.create({
      data: { name, isMultiDay, totalDays },
    });

    return NextResponse.json(event, { status: 201 });
  } catch (error) {
    console.error("POST /api/events", error);
    return NextResponse.json(
      { error: "No se pudo crear el evento." },
      { status: 500 },
    );
  }
}
