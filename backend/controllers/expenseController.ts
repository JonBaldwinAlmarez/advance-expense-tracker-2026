import type { Response } from "express";
import XLSX from "xlsx";
import expenseModel from "../models/expenseModel.js";
import type { IExpense } from "../models/expenseModel.js";
import getDateRange from "../utils/dataFilter.js";
import type { AuthRequest } from "../types/auth.js";

/* ---------- Types ---------- */

// Body for adding an expense
type AddExpenseBody = {
  description: string;
  amount: number;
  category: string;
  date: string; // ISO date string sent by the client
};

// Body for updating an expense
type UpdateExpenseBody = {
  description: string;
  amount: number;
};

// URL params for routes like /expense/update/:id
type IdParams = { id: string };

// Basic response used by most handlers
type BasicResponse = {
  success: boolean;
  message: string;
};

// Error shape returned by GET /api/expense/get when something fails
type ErrorResponse = {
  success: boolean;
  message: string;
};

// Response for PUT /api/expense/update/:id
type UpdateExpenseResponse = BasicResponse & { data?: IExpense };

// Response for GET /api/expense/overview
type OverviewResponse = {
  success: boolean;
  message?: string;
  data?: {
    totalExpense: number;
    averageExpense: number;
    numberOfTransactions: number;
    recentTransactions: IExpense[];
    range: string;
  };
};

/* ---------- Controllers ---------- */

// POST /api/expense/add  (protected: requires authMiddleware)
export async function addExpense(
  req: AuthRequest<{}, BasicResponse, AddExpenseBody>,
  res: Response<BasicResponse>,
): Promise<Response<BasicResponse>> {
  // 1. Make sure the auth middleware identified the user
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ success: false, message: "Not authorized" });
  }

  const { description, amount, category, date } = req.body;

  // 2. All fields are required
  if (!description || !amount || !category || !date) {
    return res.status(400).json({
      success: false,
      message: "All fields are required",
    });
  }

  try {
    // 3. Create and save the expense for this user
    const newExpense = new expenseModel({
      userId,
      description,
      amount,
      category,
      date: new Date(date),
    });

    await newExpense.save();
    return res.status(201).json({
      success: true,
      message: "Expense added successfully!",
    });
  } catch (error) {
    // Log the real error, send a generic message to the client
    console.error("addExpense error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}
