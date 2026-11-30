import express from "express";
import type { Router } from "express";
import authMiddleware from "../middleware/auth.js";

import {
  addIncome,
  deleteIncome,
  downloadIncomeExcel,
  getAllIncome,
  getIncomeOverview,
  updateIncome,
} from "../controllers/incomeController.js";

// Router for all /api/income routes
const incomeRouter: Router = express.Router();

// Every route below requires a valid token (authMiddleware sets req.user)
incomeRouter.post("/add", authMiddleware, addIncome); // POST   /api/income/add
incomeRouter.get("/get", authMiddleware, getAllIncome); // GET    /api/income/get

incomeRouter.get("/overview", authMiddleware, getIncomeOverview); // GET    /api/income/overview?range=monthly
incomeRouter.get("/download", authMiddleware, downloadIncomeExcel); // GET    /api/income/download

incomeRouter.put("/update/:id", authMiddleware, updateIncome); // PUT    /api/income/update/:id
incomeRouter.delete("/delete/:id", authMiddleware, deleteIncome); // DELETE /api/income/delete/:id

export default incomeRouter;
