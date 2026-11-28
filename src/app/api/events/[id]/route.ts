import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const event = await prisma.event.findUnique({
      where: { id },
      include: { expenses: { orderBy: { createdAt: "desc" } } },
    });

    if (!event) {
      return NextResponse.json(
        { error: "Evento no encontrado." },
        { status: 404 },
      );
    }

    return NextResponse.json(event);
  } catch (error) {
    console.error("GET /api/events/[id]", error);
    return NextResponse.json(
      { error: "No se pudo cargar el evento." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const status = body?.status;

    if (status !== "ACTIVE" && status !== "COMPLETED") {
      return NextResponse.json(
        { error: "Estado inválido. Usa ACTIVE o COMPLETED." },
        { status: 400 },
      );
    }

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Evento no encontrado." },
        { status: 404 },
      );
    }

    const event = await prisma.event.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json(event);
  } catch (error) {
    console.error("PATCH /api/events/[id]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el evento." },
      { status: 500 },
    );
  }
}
