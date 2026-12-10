import express from "express";
import type { Router } from "express";
import { getDashboardOverview } from "../controllers/dashboardController.js";
import authMiddleware from "../middleware/auth.js";

// Router for all /api/dashboard routes
const dashboardRouter: Router = express.Router();

// Protected route (token required; authMiddleware sets req.user)
dashboardRouter.get("/", authMiddleware, getDashboardOverview); // GET /api/dashboard

export default dashboardRouter;
