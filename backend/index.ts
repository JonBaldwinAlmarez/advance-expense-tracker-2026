import express, { Request, Response } from "express";
import cors from "cors";
import "dotenv";
import { connectDB } from "./config/db.js";
import userRouter from "./routes/userRoutes.js";
import incomeRouter from "./routes/incomeRoute.js";
import expenseRouter from "./routes/expenseRoute.js";
import dashboardRouter from "./routes/dashboardRoute.js";

const app = express();
const port = 4000;

// 🛡️ Middleware setup: Enables cross-origin requests and body parsing.
// CORS: Allows frontend clients from different origins to access the API.
// JSON Parser: Automatically parses incoming requests with JSON payloads (e.g., from fetch/axios).
// URL-Encoded Parser: Parses data sent as x-www-form-urlencoded (standard form submissions).
// 💾 Database: Initializes the connection to the MongoDB/Database instance.
connectDB();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  }),
);

// ➡️ Routes: Mounts specialized router files under respective API prefixes.
app.use("/api/user", userRouter);
app.use("/api/income", incomeRouter);
app.use("/api/expense", expenseRouter);
app.use("/api/dashboard", dashboardRouter);

app.get("/", (req: Request, res: Response) => {
  res.send("api is working");
});

app.listen(port, () => {
  console.log(`Server started on http://localhost:${port}`);
});
