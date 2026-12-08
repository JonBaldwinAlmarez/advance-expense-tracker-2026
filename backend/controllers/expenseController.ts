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

// GET /api/expense/get  (all expenses for the logged-in user, newest first)
export async function getAllExpense(
  req: AuthRequest<{}, IExpense[] | ErrorResponse>,
  res: Response<IExpense[] | ErrorResponse>,
): Promise<Response<IExpense[] | ErrorResponse>> {
  // Get user ID
  const userId = req.user?.id;

  // Check user ID
  if (!userId) {
    return res.status(401).json({ success: false, message: "Not authorized" });
  }

  try {
    const expense = await expenseModel.find({ userId }).sort({ date: -1 });
    return res.json(expense);
  } catch (error) {
    console.error("getAllExpense error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

// PUT /api/expense/update/:id
export async function updateExpense(
  req: AuthRequest<IdParams, UpdateExpenseResponse, UpdateExpenseBody>,
  res: Response<UpdateExpenseResponse>,
): Promise<Response<UpdateExpenseResponse>> {
  const userId = req.user?.id;

  // Check user ID
  if (!userId) {
    return res.status(401).json({ success: false, message: "Not authorized" });
  }

  const { id } = req.params;
  const { description, amount } = req.body;

  try {
    // Match both the id AND the owner, so users can only edit their own expenses
    const updatedExpense = await expenseModel.findOneAndUpdate(
      { _id: id, userId },
      { description, amount },
      { new: true, runValidators: true },
    );

    // null means no expense matched this id for this user
    if (!updatedExpense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }
    return res.json({
      success: true,
      message: "Expense has been updated",
      data: updatedExpense,
    });
  } catch (error) {
    console.error("updateExpense error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

// DELETE /api/expense/delete/:id
export async function deleteExpense(
  req: AuthRequest<IdParams, BasicResponse>,
  res: Response<BasicResponse>,
): Promise<Response<BasicResponse>> {
  // Get user ID and check
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ success: false, message: "Not authorized" });
  }

  try {
    // Only delete the expense if it belongs to the logged-in user
    const expense = await expenseModel.findOneAndDelete({
      _id: req.params.id,
      userId,
    });
    // Validate Expense
    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found",
      });
    }
    // Return message

    return res.json({
      success: true,
      message: "Expense deleted successfully!",
    });
  } catch (error) {
    // Catch error
    console.error("deleteExpense error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

// GET /api/expense/download  (Excel file of the user's expenses)

export async function downloadExpenseExcel(
  req: AuthRequest,
  res: Response,
): Promise<Response | void> {
  // User validation
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ success: false, message: "Not authorized" });
  }
  try {
    const expense = await expenseModel.find({ userId }).sort({ date: -1 });

    // Plain rows for the spreadsheet
    const plainData = expense.map((exp) => ({
      Description: exp.description,
      Amount: exp.amount,
      Category: exp.category,
      Date: exp.date.toLocaleDateString(),
    }));

    const worksheet = XLSX.utils.json_to_sheet(plainData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Expenses");

    // Build the file in memory so users never share a file on disk
    const buffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx",
    }) as Buffer;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="expense_details.xlsx"',
    );

    return res.send(buffer);
  } catch (error) {
    console.error("downloadExpenseExcel error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

// GET /api/expense/overview?range=monthly
export async function getExpenseOverview(
  req: AuthRequest<{}, OverviewResponse>,
  res: Response<OverviewResponse>,
): Promise<Response<OverviewResponse>> {
  // User validation
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ success: false, message: "Not authorized" });
  }

  // req.query values can be a string, array, or object, so narrow to a string
  const range: string =
    typeof req.query.range === "string" ? req.query.range : "monthly";

  try {
    // Start and end dates for the requested period
    const { start, end } = getDateRange(range);

    const expenses = await expenseModel
      .find({ userId, date: { $gte: start, $lte: end } })
      .sort({ date: -1 });

    // Totals and averages for the period
    const totalExpense = expenses.reduce((acc, cur) => acc + cur.amount, 0);
    const numberOfTransactions = expenses.length;
    const averageExpense =
      numberOfTransactions > 0 ? totalExpense / numberOfTransactions : 0;

    // The 5 most recent transactions
    const recentTransactions = expenses.slice(0, 5);

    return res.json({
      success: true,
      data: {
        totalExpense,
        averageExpense,
        numberOfTransactions,
        recentTransactions,
        range,
      },
    });
  } catch (error) {
    console.error("getExpenseOverview error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}
