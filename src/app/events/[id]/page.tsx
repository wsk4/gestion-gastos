import { notFound } from "next/navigation";
import EventDetailView from "@/components/EventDetailView";
import { prisma } from "@/lib/prisma";
import type { EventDetail } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function EventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const event = await prisma.event.findUnique({
    where: { id },
    include: { expenses: { orderBy: { createdAt: "desc" } } },
  });

  if (!event) notFound();

  const data: EventDetail = {
    id: event.id,
    name: event.name,
    isMultiDay: event.isMultiDay,
    totalDays: event.totalDays,
    startDate: event.startDate.toISOString(),
    status: event.status === "COMPLETED" ? "COMPLETED" : "ACTIVE",
    createdAt: event.createdAt.toISOString(),
    total: event.expenses.reduce(
      (sum, expense) => sum + expense.amount,
      0,
    ),
    expenseCount: event.expenses.length,
    expenses: event.expenses.map((expense) => ({
      id: expense.id,
      category: expense.category,
      subCategory: expense.subCategory,
      amount: expense.amount,
      dayNumber: expense.dayNumber,
      aiDescription: expense.aiDescription,
      imageUrl: expense.imageUrl,
      createdAt: expense.createdAt.toISOString(),
    })),
  };

  return <EventDetailView event={data} />;
}
