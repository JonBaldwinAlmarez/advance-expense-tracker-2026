import { useOutletContext } from "react-router-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import axios from "axios";
import {
  dashboardStyles,
  trendStyles,
  chartStyles,
} from "../assets/dummyStyles";
import { BASE_URL } from "../config/api";
import { CATEGORY_ICONS } from "../constants/categoryIcons";
import {
  calculateData,
  getPreviousTimeFrameRange,
  getTimeFrameRange,
} from "../services/calculationFunction";
import AddTransactions from "../components/AddTransactions";
import type { TransactionForm } from "../components/AddTransactions";
import type {
  ApiTransaction,
  LayoutOutletContext,
  TimeFrame,
  Transaction,
  TransactionType,
} from "../types/transaction";
import {
  ArrowDown,
  BarChart2,
  ChevronDown,
  ChevronUp,
  DollarSign,
  PieChartIcon,
  PiggyBank,
  Plus,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import FinancialCard from "../components/FinancialCard";
import GuageCard from "../components/GuageCard";
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

/* ---------- Types ---------- */

// One recent transaction as the dashboard endpoint sends it
type ApiRecentTransaction = ApiTransaction & {
  type?: TransactionType;
  source?: string;
};

// One slice of the expense pie chart (from the server)
type ExpenseDistributionItem = {
  category: string;
  amount: number;
  percent: number;
};

// What GET /dashboard answers. Note: the backend sends these fields directly,
// NOT wrapped in { success, data }.
type DashboardApiData = {
  monthlyIncome?: number;
  monthlyExpense?: number;
  savings?: number;
  savingsRate?: number;
  spendByCategory?: Record<string, number>;
  expenseDistribution?: ExpenseDistributionItem[];
  recentTransactions?: ApiRecentTransaction[];
};

// The server's numbers after we clean them up (used for the monthly view)
type OverviewMeta = {
  monthlyIncome?: number;
  monthlyExpense?: number;
  savings?: number;
  savingsRate?: number | null;
  spendByCategory?: Record<string, number>;
  expenseDistribution?: ExpenseDistributionItem[];
  recentTransactions?: Transaction[];
};

// One gauge on the dashboard
type GaugeItem = {
  name: string;
  value: number;
  max: number;
};

// One slice of the chart we draw
type ChartSlice = {
  name: string;
  value: number;
};

/* ---------- Constants ---------- */

// Every period the user can pick, in the order the buttons appear.
// Outside the component so it is not rebuilt on every render.
const TIME_FRAMES: TimeFrame[] = ["daily", "weekly", "monthly"];

// Slice colors of the expense pie chart (repeats when there are more slices)
const PIE_COLORS: string[] = [
  "#06b6d4",
  "#3b82f6",
  "#0ea5e9",
  "#8b5cf6",
  "#f97316",
  "#14b8a6",
  "#eab308",
  "#ec4899",
];

/* ---------- Helpers ---------- */

// Authorization header. The token may be in either storage, depending on
// whether "Remember me" was ticked at login.
const getAuthHeader = (): Record<string, string> => {
  const token =
    localStorage.getItem("token") ?? sessionStorage.getItem("token");

  // No trailing space after the token (the old code added one by mistake)
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// "$1,200" or "-$500" (the minus sign comes before the dollar sign)
const formatCurrency = (n: number): string =>
  `${n < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString()}`;

// Icon for a category, with a dollar sign for categories we have no icon for
const getCategoryIcon = (category: string): ReactNode =>
  CATEGORY_ICONS[category] ?? <DollarSign className="w-4 h-4" />;

// Today as YYYY-MM-DD in the user's LOCAL time zone
// (toISOString() uses UTC, which is yesterday early in the morning here)
const todayString = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
};

// Starting values of the "add transaction" form
const getEmptyForm = (): TransactionForm => ({
  date: todayString(),
  description: "",
  amount: "",
  type: "expense",
  category: "Food",
});

// Turns "2026-12-22" into a full ISO date using the current time of day,
// so transactions added on the same day keep their order
const toIsoWithClientTime = (dateValue?: string): string => {
  if (!dateValue) {
    return new Date().toISOString();
  }

  if (typeof dateValue === "string" && dateValue.length === 10) {
    const now = new Date();
    const hhmmss = now.toTimeString().slice(0, 8);
    const combined = new Date(`${dateValue}T${hhmmss}`);
    return combined.toISOString();
  }

  try {
    return new Date(dateValue).toISOString();
  } catch (err) {
    return new Date().toISOString();
  }
};

// True when the date falls on or between the start and end days
const isDateInRange = (date: string, start: Date, end: Date): boolean => {
  const transactionDate = new Date(date);
  const startDate = new Date(start);
  const endDate = new Date(end);
  transactionDate.setHours(0, 0, 0, 0);
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);

  return transactionDate >= startDate && transactionDate <= endDate;
};

// Sort function: newest first (Date objects can't be subtracted directly)
const byNewest = (a: Transaction, b: Transaction): number =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

// Cleans one server transaction into the shape the UI uses
const normalizeRecent = (item: ApiRecentTransaction): Transaction => {
  const typeFromServer: TransactionType =
    item.type ?? (item.category ? "expense" : "income");
  const amountNum = Number(item.amount) || 0;

  const isoDate = item.date
    ? new Date(item.date).toISOString()
    : item.createdAt
      ? new Date(item.createdAt).toISOString()
      : new Date().toISOString();

  return {
    id: item._id ?? item.id ?? String(Date.now() + Math.random()),
    date: isoDate,
    description:
      item.description ||
      item.note ||
      item.title ||
      (typeFromServer === "income"
        ? item.source || "Income"
        : item.category || "Expense"),
    amount: amountNum,
    type: typeFromServer,
    category:
      item.category || (typeFromServer === "income" ? "Salary" : "Other"),
    raw: item,
  };
};

export default function Dashbroard() {
  // Data and actions provided by Layout through <Outlet context>.
  // IMPORTANT: Layout must pass ALL transactions (not only the selected
  // period), because this page does its own filtering below.
  const {
    transactions: outletTransactions,
    timeFrame,
    setTimeFrame,
    addTransaction,
  } = useOutletContext<LayoutOutletContext>();

  const [showModal, setShowModal] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [overviewMeta, setOverviewMeta] = useState<OverviewMeta>({});
  const [showAllIncome, setShowAllIncome] = useState<boolean>(false);
  const [showAllExpense, setShowAllExpense] = useState<boolean>(false);

  const [newTransaction, setNewTransaction] =
    useState<TransactionForm>(getEmptyForm);

  // Start/end of the selected period and of the one before it
  const timeFrameRange = useMemo(
    () => getTimeFrameRange(timeFrame),
    [timeFrame],
  );
  const prevTimeFrameRange = useMemo(
    () => getPreviousTimeFrameRange(timeFrame),
    [timeFrame],
  );

  // Transactions inside the selected period
  const filteredTransactions = useMemo(
    () =>
      outletTransactions.filter((t) =>
        isDateInRange(t.date, timeFrameRange.start, timeFrameRange.end),
      ),
    [outletTransactions, timeFrameRange],
  );

  // Transactions inside the period before it (for the "vs last period" change)
  const prevFilteredTransactions = useMemo(
    () =>
      outletTransactions.filter((t) =>
        isDateInRange(t.date, prevTimeFrameRange.start, prevTimeFrameRange.end),
      ),
    [outletTransactions, prevTimeFrameRange],
  );

  // Totals for the selected period (calculateData already includes savings)
  const currentTimeFrameData = useMemo(
    () => calculateData(filteredTransactions),
    [filteredTransactions],
  );

  // Totals for the previous period
  const prevTimeFrameData = useMemo(
    () => calculateData(prevFilteredTransactions),
    [prevFilteredTransactions],
  );

  // For the monthly view, prefer the server's numbers when we have them
  const displayIncome: number =
    timeFrame === "monthly" && typeof overviewMeta.monthlyIncome === "number"
      ? overviewMeta.monthlyIncome
      : currentTimeFrameData.income;

  const displayExpenses: number =
    timeFrame === "monthly" && typeof overviewMeta.monthlyExpense === "number"
      ? overviewMeta.monthlyExpense
      : currentTimeFrameData.expenses;

  const displaySavings: number =
    timeFrame === "monthly" && typeof overviewMeta.savings === "number"
      ? overviewMeta.savings
      : currentTimeFrameData.savings;

  // The three gauges. This is calculated from the display values instead of
  // being stored in state, so it can never disagree with them.
  const gaugeData = useMemo<GaugeItem[]>(
    () => [
      {
        name: "Income",
        value: displayIncome,
        max: Math.max(displayIncome, 5000),
      },
      {
        name: "Spent",
        value: displayExpenses,
        max: Math.max(displayExpenses, 3000),
      },
      {
        name: "Savings",
        value: displaySavings,
        max: Math.max(Math.abs(displaySavings), 2000),
      },
    ],
    [displayIncome, displayExpenses, displaySavings],
  );

  // Percent change in spending versus the previous period
  const expenseChange = useMemo<number>(() => {
    const prev = prevTimeFrameData.expenses;
    const curr = displayExpenses;
    if (!prev) {
      if (!curr) return 0;
      return 100;
    }
    return Math.round(((curr - prev) / prev) * 100);
  }, [prevTimeFrameData, displayExpenses]);

  // Savings as a percent of income (0 when there is no income)
  const savingsPercent: number =
    displayIncome > 0 ? Math.round((displaySavings / displayIncome) * 100) : 0;

  // Text under the expenses figure, e.g. "12% increase vs last month"
  const previousLabel: string = prevTimeFrameRange.label.toLowerCase();
  const expenseTrendText: string =
    expenseChange === 0
      ? `No change vs ${previousLabel}`
      : `${Math.abs(expenseChange)}% ${
          expenseChange > 0 ? "increase" : "decrease"
        } vs ${previousLabel}`;

  // Expense pie chart data: the server's version for the monthly view,
  // otherwise totals per category from the filtered transactions
  const financialOverviewData = useMemo<ChartSlice[]>(() => {
    if (
      timeFrame === "monthly" &&
      overviewMeta.expenseDistribution &&
      Array.isArray(overviewMeta.expenseDistribution) &&
      overviewMeta.expenseDistribution.length > 0
    ) {
      return overviewMeta.expenseDistribution.map((d) => ({
        name: d.category,
        value: Math.round(Number(d.amount) || 0),
      }));
    }

    const categories: Record<string, number> = {};
    filteredTransactions.forEach((transaction) => {
      if (transaction.type === "expense") {
        categories[transaction.category] =
          (categories[transaction.category] || 0) + transaction.amount;
      }
    });

    return Object.keys(categories).map((category) => ({
      name: category,
      value: Math.round(categories[category]),
    }));
  }, [filteredTransactions, overviewMeta, timeFrame]);

  // Recent transactions from the server, split by type, newest first
  const serverRecentIncome = useMemo(
    () =>
      (overviewMeta.recentTransactions ?? [])
        .filter((t) => t.type === "income")
        .sort(byNewest),
    [overviewMeta.recentTransactions],
  );
  const serverRecentExpense = useMemo(
    () =>
      (overviewMeta.recentTransactions ?? [])
        .filter((t) => t.type === "expense")
        .sort(byNewest),
    [overviewMeta.recentTransactions],
  );

  // The same lists built from the transactions in the selected period
  const incomeTransactions = useMemo(
    () =>
      filteredTransactions.filter((t) => t.type === "income").sort(byNewest),
    [filteredTransactions],
  );

  const expenseTransactions = useMemo(
    () =>
      filteredTransactions.filter((t) => t.type === "expense").sort(byNewest),
    [filteredTransactions],
  );

  // Use the server's list for the monthly view when it has data
  const incomeListForDisplay: Transaction[] =
    timeFrame === "monthly" && serverRecentIncome.length > 0
      ? serverRecentIncome
      : incomeTransactions;

  const expenseListForDisplay: Transaction[] =
    timeFrame === "monthly" && serverRecentExpense.length > 0
      ? serverRecentExpense
      : expenseTransactions;

  // Show 3 rows, or all of them after "View all"
  const displayedIncome: Transaction[] = showAllIncome
    ? incomeListForDisplay
    : incomeListForDisplay.slice(0, 3);

  const displayedExpense: Transaction[] = showAllExpense
    ? expenseListForDisplay
    : expenseListForDisplay.slice(0, 3);

  // Loads the dashboard numbers from GET /api/dashboard
  const fetchDashboardOverview = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);

      // The backend answers with the data itself (no { success, data } wrapper)
      const response = await axios.get<DashboardApiData>(
        `${BASE_URL}/dashboard`,
        { headers: getAuthHeader() },
      );
      const data = response.data;

      const monthlyIncome = Number(data.monthlyIncome || 0);
      const monthlyExpense = Number(data.monthlyExpense || 0);

      setOverviewMeta({
        monthlyIncome,
        monthlyExpense,
        savings:
          typeof data.savings !== "undefined"
            ? Number(data.savings)
            : monthlyIncome - monthlyExpense,
        savingsRate:
          typeof data.savingsRate !== "undefined" ? data.savingsRate : null,
        spendByCategory: data.spendByCategory || {},
        expenseDistribution: data.expenseDistribution || [],
        recentTransactions: (data.recentTransactions || []).map(
          normalizeRecent,
        ),
      });
    } catch (err) {
      console.error(
        "Failed to fetch dashboard overview:",
        axios.isAxiosError(err) ? (err.response?.data ?? err.message) : err,
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Load the overview on first render and again whenever the transaction
  // list changes (after adding, editing, deleting, or refreshing), so the
  // server numbers never go stale
  useEffect(() => {
    void fetchDashboardOverview();
  }, [fetchDashboardOverview, outletTransactions]);

  // Called by the modal's form. The modal already calls e.preventDefault().
  const handleAddTransaction = async (): Promise<void> => {
    const amount = parseFloat(newTransaction.amount);

    // Ignore the submit when the required fields are missing or invalid
    if (!newTransaction.description || !(amount > 0)) return;

    try {
      setLoading(true);

      // Layout's addTransaction sends the request and reloads the list
      await addTransaction({
        type: newTransaction.type,
        description: newTransaction.description,
        amount,
        category: newTransaction.category,
        date: toIsoWithClientTime(newTransaction.date),
      });

      // Reset the form and close the modal
      setNewTransaction(getEmptyForm());
      setShowModal(false);
    } catch (error) {
      console.error("Failed to add transaction: ", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    // aria-busy tells screen readers the page is refreshing while loading
    <div className={dashboardStyles.container} aria-busy={loading}>
      {/* Header card: title, add button, and time frame buttons */}
      <div className={dashboardStyles.headerContainer}>
        {/* Title on the left, Add button on the right */}
        <div className={dashboardStyles.headerContent}>
          <div>
            <h1 className={dashboardStyles.headerTitle}>Finance Board</h1>
            <p className={dashboardStyles.headerSubtitle}>
              Track your income and expenses
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className={dashboardStyles.addButton}>
            <Plus size={20} />
            Add Transaction
          </button>
        </div>

        {/* Time frame buttons */}
        <div className={dashboardStyles.timeFrameContainer}>
          <div className={dashboardStyles.timeFrameWrapper}>
            {TIME_FRAMES.map((frame) => (
              <button
                key={frame}
                type="button"
                onClick={() => setTimeFrame(frame)}
                className={dashboardStyles.timeFrameButton(
                  timeFrame === frame,
                )}>
                {frame.charAt(0).toUpperCase() + frame.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary cards: balance, expenses, and savings for the selected period */}
      <div className={dashboardStyles.summaryGrid}>
        {/* Balance (income minus expenses) with income and expense badges */}
        <FinancialCard
          icon={
            <div className={dashboardStyles.walletIconContainer}>
              <Wallet className="w-5 h-5 text-cyan-500" />
            </div>
          }
          label="Total Balance"
          value={formatCurrency(displaySavings)}
          additionalContent={
            <div className="flex items-center gap-2 mt-2 text-sm">
              <span className={dashboardStyles.balanceBadge}>
                +{formatCurrency(displayIncome)}
              </span>
              <span className={dashboardStyles.expenseBadge}>
                -{formatCurrency(displayExpenses)}
              </span>
            </div>
          }
        />

        {/* Expenses with the change compared to the previous period */}
        <FinancialCard
          icon={
            <div className={dashboardStyles.arrowDownIconContainer}>
              <ArrowDown className="w-5 h-5 text-orange-500" />
            </div>
          }
          label={`${timeFrameRange.label} Expenses`}
          value={formatCurrency(displayExpenses)}
          additionalContent={
            <div
              className={`flex items-center gap-1 mt-2 text-xs ${
                expenseChange >= 0 ? trendStyles.positive : trendStyles.negative
              }`}>
              {expenseChange >= 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              <span>{expenseTrendText}</span>
            </div>
          }
        />

        {/* Savings with the percent of income saved */}
        <FinancialCard
          icon={
            <div className={dashboardStyles.piggyBankIconContainer}>
              <PiggyBank className="w-5 h-5 text-violet-500" />
            </div>
          }
          label={`${timeFrameRange.label} Savings`}
          value={formatCurrency(displaySavings)}
          additionalContent={
            <div className="flex items-center gap-2 mt-2 text-xs text-violet-500">
              <div className="flex items-center gap-1">
                <BarChart2 className="w-4 h-4" />
                <span>{savingsPercent}% of income</span>
              </div>

              {/* The server's rate only describes the month, so show it only then */}
              {timeFrame === "monthly" &&
                typeof overviewMeta.savingsRate === "number" && (
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      overviewMeta.savingsRate < 0
                        ? trendStyles.negativeRate
                        : trendStyles.positiveRate
                    }`}>
                    {overviewMeta.savingsRate}%
                  </span>
                )}
            </div>
          }
        />
      </div>

      {/* Gauges: one card each for income, spent, and savings */}
      <div className={dashboardStyles.gaugeGrid}>
        {gaugeData.map((gauge) => (
          <GuageCard
            key={gauge.name}
            gauge={gauge}
            colorInfo={gauge.name}
            timeFrameLabel={timeFrameRange.label}
          />
        ))}
      </div>

      {/* Expense distribution pie - Hidden on mobile */}
      <div className={dashboardStyles.pieChartContainer}>
        <div className={dashboardStyles.pieChartHeader}>
          <h3 className={dashboardStyles.pieChartTitle}>
            <PieChartIcon className="w-6 h-6 text-teal-500" />
            Expense Distribution
            <span className={dashboardStyles.listSubtitle}>
              {" "}
              ({timeFrameRange.label})
            </span>
          </h3>
        </div>

        <div className={dashboardStyles.pieChartHeight}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart className={chartStyles.pieChart}>
              <Pie
                data={financialOverviewData}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={110}
                paddingAngle={2}
                dataKey="value"
                label={({
                  name,
                  percent,
                }: {
                  name?: string;
                  percent?: number;
                }) => `${name ?? ""}: ${Math.round((percent ?? 0) * 100)}%`}
                labelLine={false}>
                {financialOverviewData.map((entry, index) => (
                  <Cell
                    key={`cell-${entry.name}`}
                    fill={PIE_COLORS[index % PIE_COLORS.length]}
                    stroke="#fff"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip
                // value can be a string, number, or array, so convert it first
                formatter={(value) =>
                  [formatCurrency(Number(value)), "Amount"] as [string, string]
                }
                contentStyle={dashboardStyles.tooltipContent}
                itemStyle={dashboardStyles.tooltipItem}
              />
              <Legend
                layout="horizontal"
                verticalAlign="bottom"
                align="center"
                formatter={(v: string) => (
                  <span className={dashboardStyles.legendText}>{v}</span>
                )}
                iconSize={10}
                iconType="circle"
                wrapperStyle={dashboardStyles.legendWrapper}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent income and expense lists */}
      <div className={dashboardStyles.listsGrid}>
        {/* Income Column */}
        <div className={dashboardStyles.listContainer}>
          <div className={dashboardStyles.listHeader}>
            <h3 className={dashboardStyles.listTitle}>
              <TrendingUp className="w-6 h-6 text-green-500" /> Recent Income{" "}
              <span className={dashboardStyles.listSubtitle}>
                {" "}
                ({timeFrameRange.label})
              </span>
            </h3>
            <span className={dashboardStyles.incomeCountBadge}>
              {incomeListForDisplay.length} records
            </span>
          </div>

          <div className={dashboardStyles.transactionList}>
            {displayedIncome.map((transaction) => (
              <div
                key={transaction.id}
                className={dashboardStyles.incomeTransactionItem}>
                <div className={dashboardStyles.transactionContent}>
                  <div className={dashboardStyles.incomeIconContainer}>
                    <span className="text-blue-600">
                      {getCategoryIcon(transaction.category)}
                    </span>
                  </div>
                  <div>
                    <p className={dashboardStyles.transactionDescription}>
                      {transaction.description}
                    </p>
                    <p className={dashboardStyles.transactionCategory}>
                      {transaction.category}
                    </p>
                  </div>
                </div>
                <div className={dashboardStyles.transactionAmount}>
                  <p className={dashboardStyles.incomeAmount}>
                    +${Math.abs(transaction.amount).toLocaleString()}
                  </p>
                  <p className={dashboardStyles.transactionDate}>
                    {new Date(transaction.date).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}

            {/* Empty state */}
            {incomeListForDisplay.length === 0 && (
              <div className={dashboardStyles.emptyState}>
                <div
                  className={dashboardStyles.emptyIconContainer("bg-green-50")}>
                  <DollarSign className="w-8 h-8 text-green-400" />
                </div>
                <p className={dashboardStyles.emptyText}>
                  No income transactions
                </p>
              </div>
            )}

            {/* Show more / less */}
            {incomeListForDisplay.length > 3 && (
              <div className={dashboardStyles.viewAllContainer}>
                <button
                  type="button"
                  onClick={() => setShowAllIncome((prev) => !prev)}
                  className={dashboardStyles.viewAllButton}>
                  {showAllIncome ? (
                    <>
                      <ChevronUp className="w-5 h-5" />
                      Show Less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-5 h-5" />
                      View All Income ({incomeListForDisplay.length})
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Expense Column */}
        <div className={dashboardStyles.listContainer}>
          <div className={dashboardStyles.listHeader}>
            <h3 className={dashboardStyles.listTitle}>
              <ArrowDown className="w-6 h-6 text-orange-500" /> Recent Expenses{" "}
              <span className={dashboardStyles.listSubtitle}>
                {" "}
                ({timeFrameRange.label})
              </span>
            </h3>
            <span className={dashboardStyles.expenseCountBadge}>
              {expenseListForDisplay.length} records
            </span>
          </div>

          <div className={dashboardStyles.transactionList}>
            {displayedExpense.map((transaction) => (
              <div
                key={transaction.id}
                className={dashboardStyles.expenseTransactionItem}>
                <div className={dashboardStyles.transactionContent}>
                  <div className={dashboardStyles.expenseIconContainer}>
                    <span className="text-blue-600">
                      {getCategoryIcon(transaction.category)}
                    </span>
                  </div>
                  <div>
                    <p className={dashboardStyles.transactionDescription}>
                      {transaction.description}
                    </p>
                    <p className={dashboardStyles.transactionCategory}>
                      {transaction.category}
                    </p>
                  </div>
                </div>
                <div className={dashboardStyles.transactionAmount}>
                  <p className={dashboardStyles.expenseAmount}>
                    -${Math.abs(transaction.amount).toLocaleString()}
                  </p>
                  <p className={dashboardStyles.transactionDate}>
                    {new Date(transaction.date).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}

            {/* Empty state */}
            {expenseListForDisplay.length === 0 && (
              <div className={dashboardStyles.emptyState}>
                <div
                  className={dashboardStyles.emptyIconContainer(
                    "bg-orange-50",
                  )}>
                  <ShoppingCart className="w-8 h-8 text-orange-400" />
                </div>
                <p className={dashboardStyles.emptyText}>
                  No expense transactions
                </p>
              </div>
            )}

            {/* Show more / less */}
            {expenseListForDisplay.length > 3 && (
              <div className={dashboardStyles.viewAllContainer}>
                <button
                  type="button"
                  onClick={() => setShowAllExpense((prev) => !prev)}
                  className={dashboardStyles.viewAllButton}>
                  {showAllExpense ? (
                    <>
                      <ChevronUp className="w-5 h-5" />
                      Show Less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-5 h-5" />
                      View All Expenses ({expenseListForDisplay.length})
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* The "add transaction" modal (renders nothing while closed) */}
      <AddTransactions
        showModal={showModal}
        setShowModal={setShowModal}
        newTransaction={newTransaction}
        setNewTransaction={setNewTransaction}
        handleAddTransaction={handleAddTransaction}
      />
    </div>
  );
}
