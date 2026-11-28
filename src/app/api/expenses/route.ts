import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CATEGORIES, isCategoryKey } from "@/lib/categories";

export const dynamic = "force-dynamic";

const MAX_AMOUNT = 1_000_000_000;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);

    const eventId = typeof body?.eventId === "string" ? body.eventId : "";
    const category = body?.category;
    const subCategory =
      typeof body?.subCategory === "string" && body.subCategory.trim()
        ? body.subCategory.trim()
        : null;
    const amount = Number(body?.amount);
    const dayNumber = Number(body?.dayNumber);
    const aiDescription =
      typeof body?.aiDescription === "string" && body.aiDescription.trim()
        ? body.aiDescription.trim().slice(0, 500)
        : null;
    const imageUrl =
      typeof body?.imageUrl === "string" && body.imageUrl.startsWith("/uploads/")
        ? body.imageUrl
        : null;

    if (!eventId) {
      return NextResponse.json(
        { error: "Falta el evento." },
        { status: 400 },
      );
    }
    if (!isCategoryKey(category)) {
      return NextResponse.json(
        { error: "Selecciona una categoría válida." },
        { status: 400 },
      );
    }
    if (CATEGORIES[category].subCategories && !subCategory) {
      return NextResponse.json(
        { error: "Para combustible debes elegir Bencina o Petróleo." },
        { status: 400 },
      );
    }
    if (!Number.isFinite(amount) || Math.round(amount) <= 0) {
      return NextResponse.json(
        { error: "El monto debe ser mayor que cero." },
        { status: 400 },
      );
    }
    if (Math.round(amount) > MAX_AMOUNT) {
      return NextResponse.json(
        { error: "El monto es demasiado alto." },
        { status: 400 },
      );
    }

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      return NextResponse.json(
        { error: "Evento no encontrado." },
        { status: 404 },
      );
    }

    const maxDay = event.isMultiDay ? event.totalDays : 1;
    const safeDay = Number.isFinite(dayNumber)
      ? Math.min(maxDay, Math.max(1, Math.round(dayNumber)))
      : 1;

    const expense = await prisma.expense.create({
      data: {
        eventId,
        category,
        subCategory: CATEGORIES[category].subCategories ? subCategory : null,
        amount: Math.round(amount),
        dayNumber: safeDay,
        aiDescription,
        imageUrl,
      },
    });

    return NextResponse.json(expense, { status: 201 });
  } catch (error) {
    console.error("POST /api/expenses", error);
    return NextResponse.json(
      { error: "No se pudo guardar el gasto." },
      { status: 500 },
    );
  }
}
