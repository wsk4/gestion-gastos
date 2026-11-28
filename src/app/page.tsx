import HomeView from "@/components/HomeView";
import { prisma } from "@/lib/prisma";
import type { EventSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const events = await prisma.event.findMany({
    orderBy: { createdAt: "desc" },
    include: { expenses: { select: { amount: true } } },
  });

  const data: EventSummary[] = events.map((event) => ({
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
  }));

  return <HomeView events={data} />;
}
