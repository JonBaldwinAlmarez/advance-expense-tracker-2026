import type {
  ApiBody,
  ApiTransaction,
  TimeFrame,
  Transaction,
  TransactionType,
} from "../types/transaction";

// Pure functions only: no React, no network. Easy to test and reuse.

// Keeps only the transactions inside the chosen period
export const filterTransactions = (
  transactions: Transaction[],
  frame: TimeFrame,
): Transaction[] => {
  const now = new Date();
  // Today at 00:00 (a Date, so it can be compared with other Dates)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (frame) {
    case "daily":
      return transactions.filter((t) => new Date(t.date) >= today);
    case "weekly": {
      // Sunday of this week at 00:00
      const startOfWeek = new Date(today);
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
      return transactions.filter((t) => new Date(t.date) >= startOfWeek);
    }
    case "monthly":
      // Same month AND same year (matching the month alone mixes years)
      return transactions.filter((t) => {
        const d = new Date(t.date);
        return (
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      });
    default:
      return transactions;
  }
};

// Pulls the array out of whatever shape the API returned
export const safeArrayFromResponse = (
  body: ApiBody | undefined,
): ApiTransaction[] => {
  if (!body) return [];
  if (Array.isArray(body)) return body;
  // The income endpoint wraps its list in { income: [...] }
  return body.data ?? body.income ?? body.incomes ?? body.expenses ?? [];
};

// Turns an API object into the clean shape the UI uses
export const normalizeTransaction = (
  t: ApiTransaction,
  type: TransactionType,
): Transaction => ({
  id: t._id ?? t.id ?? Math.random().toString(36).slice(2),
  description: t.description ?? t.title ?? t.note ?? "",
  amount: Number(t.amount ?? t.value ?? 0) || 0,
  date: t.date ?? t.createdAt ?? new Date().toISOString(),
  category: t.category || "Other",
  type,
  raw: t,
});

// Adds up the amounts of one transaction type
export const sumByType = (list: Transaction[], type: TransactionType): number =>
  list.filter((t) => t.type === type).reduce((sum, t) => sum + t.amount, 0);

// Percent change from previous to current (0 when there is nothing to compare)
export const percentChange = (current: number, previous: number): number =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : 0;

// Label shown next to "Financial Overview"
export const getTimeFrameLabel = (frame: TimeFrame): string =>
  frame === "daily" ? "Today" : frame === "weekly" ? "This Week" : "This Month";
