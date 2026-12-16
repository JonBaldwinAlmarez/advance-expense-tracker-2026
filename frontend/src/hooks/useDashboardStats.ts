import { useMemo } from "react";
import { percentChange, sumByType } from "../utils/transactions";
import type { Stats, Transaction } from "../types/transaction";

// Derives the dashboard numbers from the transaction list.
// useMemo means the maths only re-runs when the list changes.
export function useDashboardStats(transactions: Transaction[]) {
  // Totals and percentages for the stat cards
  const stats = useMemo<Stats>(() => {
    const now = new Date();

    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);

    const sixtyDaysAgo = new Date(now);
    sixtyDaysAgo.setDate(now.getDate() - 60);

    // The last 30 days
    const last30Days = transactions.filter(
      (t) => new Date(t.date) >= thirtyDaysAgo,
    );
    const last30DaysIncome = sumByType(last30Days, "income");
    const last30DaysExpenses = sumByType(last30Days, "expense");

    // The 30 days before that (for the "vs last month" percentages)
    const previous30Days = transactions.filter((t) => {
      const d = new Date(t.date);
      return d >= sixtyDaysAgo && d < thirtyDaysAgo;
    });
    const previous30DaysIncome = sumByType(previous30Days, "income");
    const previous30DaysExpenses = sumByType(previous30Days, "expense");

    // All time
    const allTimeIncome = sumByType(transactions, "income");
    const allTimeExpenses = sumByType(transactions, "expense");

    const savingsRate =
      last30DaysIncome > 0
        ? Math.round(
            ((last30DaysIncome - last30DaysExpenses) / last30DaysIncome) * 100,
          )
        : 0;

    return {
      totalTransactions: transactions.length,
      last30DaysIncome,
      last30DaysExpenses,
      last30DaysSavings: last30DaysIncome - last30DaysExpenses,
      allTimeIncome,
      allTimeExpenses,
      allTimeSavings: allTimeIncome - allTimeExpenses,
      last30DaysCount: last30Days.length,
      savingsRate,
      incomeChange: percentChange(last30DaysIncome, previous30DaysIncome),
      expenseChange: percentChange(last30DaysExpenses, previous30DaysExpenses),
    };
  }, [transactions]);

  // The 5 biggest expense categories as [category, total] pairs
  const topCategories = useMemo<[string, number][]>(() => {
    const totals = transactions
      .filter((t) => t.type === "expense")
      .reduce<Record<string, number>>((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {});

    return Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [transactions]);

  return { stats, topCategories };
}
