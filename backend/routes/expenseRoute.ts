import express from "express";
import type { Router } from "express";
import authMiddleware from "../middleware/auth.js";

// Import all functions
import {
  addExpense,
  getAllExpense,
  updateExpense,
  deleteExpense,
  downloadExpenseExcel,
  getExpenseOverview,
} from "../controllers/expenseController.js";

// Router for all /api/expense routes
const expenseRouter: Router = express.Router();

// Every route below requires a valid token (authMiddleware sets req.user)
expenseRouter.post("/add", authMiddleware, addExpense); // POST   /api/expense/add
expenseRouter.get("/get", authMiddleware, getAllExpense); // GET    /api/expense/get
expenseRouter.get("/overview", authMiddleware, getExpenseOverview); // GET    /api/expense/overview?range=monthly
expenseRouter.get("/download", authMiddleware, downloadExpenseExcel); // GET    /api/expense/download
expenseRouter.put("/update/:id", authMiddleware, updateExpense); // PUT    /api/expense/update/:id
expenseRouter.delete("/delete/:id", authMiddleware, deleteExpense); // DELETE /api/expense/delete/:id

export default expenseRouter;
