import type { Response } from "express";
import type { Types } from "mongoose";
import incomeModel from "../models/incomeSchema.js";
import expenseModel from "../models/expenseModel.js";
import type { AuthRequest } from "../types/auth.js";

/* ---------- Types ---------- */

// One income or expense row in the "recent transactions" list.

// createdAt exists at runtime because the models use { timestamps: true }.

type Transaction = {
  _id: Types.ObjectId;
  description: string;
  amount: number;
  category: string;
  date: Date;
  createdAt?: Date;
  type: "income" | "expense";
};

// Total spent in one category, used for the pie chart
type CategoryShare = {
  category: string;
  amount: number;
  percent: number; // share of the month's total expenses (0-100)
};

// Successful response for GET /api/dashboard/overview
type DashboardData = {
  monthlyIncome: number;
  monthlyExpense: number;
  savings: number;
  savingsRate: number; // percent of income saved (0-100)
  recentTransactions: Transaction[];
  spendByCategory: Record<string, number>;
  expenseDistribution: CategoryShare[];
};

// Error response
type ErrorResponse = {
  success: boolean;
  message: string;
};

/* ---------- Helpers ---------- */
// Time used to sort a transaction: when it was created, falling back to its date
const sortTime = (t: Transaction): number =>
  new Date(t.createdAt ?? t.date).getTime();

/** ---------- Controllers ---------- */

export async function getDashboardOverview(
  req: AuthRequest<{}, DashboardData | ErrorResponse>,
  res: Response<DashboardData | ErrorResponse>,
): Promise<Response<DashboardData | ErrorResponse>> {
  // 1. Get the user id from the auth middleware (user validation)
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ success: false, message: "Not authorized" });
  }

  // 2. Current date and the first day of this month at 00:00
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  try {
    // 3. Get this month's incomes (lean() returns plain objects, not documents)
    const incomes = await incomeModel
      .find({
        userId,
        date: { $gte: startOfMonth, $lte: now },
      })
      .lean();

    // 4. Get this month's expenses
    const expenses = await expenseModel
      .find({
        userId,
        date: { $gte: startOfMonth, $lte: now },
      })
      .lean();

    // 5. Totals for the month
    const monthlyIncome: number = incomes.reduce(
      (acc, cur) => acc + Number(cur.amount || 0),
      0,
    );
    const monthlyExpense: number = expenses.reduce(
      (acc, cur) => acc + Number(cur.amount || 0),
      0,
    );

    // 6. Savings and savings rate (avoid dividing by zero)
    const savings: number = monthlyIncome - monthlyExpense;
    const savingsRate: number =
      monthlyIncome === 0 ? 0 : Math.round((savings / monthlyIncome) * 100);

    // 7. Merge incomes and expenses into one list, newest first
    const recentTransactions: Transaction[] = [
      ...incomes.map((i) => ({ ...i, type: "income" as const })),
      ...expenses.map((e) => ({ ...e, type: "expense" as const })),
    ].sort((a, b) => sortTime(b) - sortTime(a));

    // 8. Total spent per category
    const spendByCategory: Record<string, number> = {};
    for (const exp of expenses) {
      const cat: string = exp.category || "Other";
      spendByCategory[cat] =
        (spendByCategory[cat] || 0) + Number(exp.amount || 0);
    }

    // 9. Category totals with their percentage share, for the chart
    const expenseDistribution: CategoryShare[] = Object.entries(
      spendByCategory,
    ).map(([category, amount]) => ({
      category,
      amount,
      percent:
        monthlyExpense === 0 ? 0 : Math.round((amount / monthlyExpense) * 100),
    }));

    // 10. Send everything the dashboard needs
    return res.status(200).json({
      monthlyIncome,
      monthlyExpense,
      savings,
      savingsRate,
      recentTransactions,
      spendByCategory,
      expenseDistribution,
    });
  } catch (error) {
    // Log the real error, send a generic message to the client
    console.error("getDashboardOverview error:", error);
    return res.status(500).json({
      success: false,
      message: "Dashboard fetch failed",
    });
  }
}
