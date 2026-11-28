export type EventSummary = {
  id: string;
  name: string;
  isMultiDay: boolean;
  totalDays: number;
  startDate: string;
  status: "ACTIVE" | "COMPLETED";
  createdAt: string;
  total: number;
  expenseCount: number;
};

export type ExpenseDTO = {
  id: string;
  category: string;
  subCategory: string | null;
  amount: number;
  dayNumber: number;
  aiDescription: string | null;
  imageUrl: string | null;
  createdAt: string;
};

export type EventDetail = EventSummary & {
  expenses: ExpenseDTO[];
};
