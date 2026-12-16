import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Outlet } from "react-router-dom";
import axios from "axios";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  DollarSign,
  Gift,
  Home,
  Info,
  PieChart,
  PiggyBank,
  RefreshCcw,
  ShoppingCart,
  TrendingUp,
  Utensils,
  Zap,
} from "lucide-react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import { styles } from "../assets/dummyStyles";
import type { User } from "../types/user";

const BASE_URL = "http://localhost:4000/api";

/* ---------- Types ---------- */

// Props passed in by App
type LayoutProps = {
  user: User | null; // null means "not logged in"
  onLogout: () => void;
};

type TransactionType = "income" | "expense";

// Period used to filter the transaction list
type TimeFrame = "daily" | "weekly" | "monthly";

// One income or expense exactly as the API sends it (fields vary by endpoint)
type ApiTransaction = {
  _id?: string;
  id?: string;
  description?: string;
  title?: string;
  note?: string;
  amount?: number | string;
  value?: number | string;
  date?: string;
  createdAt?: string;
  category?: string;
};

// The API may return a bare array or an object wrapping the array
type ApiBody =
  | ApiTransaction[]
  | {
      data?: ApiTransaction[];
      income?: ApiTransaction[];
      incomes?: ApiTransaction[];
      expenses?: ApiTransaction[];
    };

// One income or expense after we clean it up for the UI
type Transaction = {
  id: string;
  description: string;
  amount: number;
  date: string; // ISO date string
  category: string;
  type: TransactionType;
  raw: ApiTransaction; // the original API object
};

// Body sent when adding a transaction
type NewTransaction = {
  type: TransactionType;
  description: string;
  amount: number;
  category: string;
  date: string;
};

// Body sent when editing a transaction (the API updates these two fields)
type EditTransaction = {
  type: TransactionType;
  description: string;
  amount: number;
};

// Numbers shown in the stat cards
type Stats = {
  totalTransactions: number;
  last30DaysIncome: number;
  last30DaysExpenses: number;
  last30DaysSavings: number;
  allTimeIncome: number;
  allTimeExpenses: number;
  allTimeSavings: number;
  last30DaysCount: number;
  savingsRate: number; // percent of income saved (0-100)
  incomeChange: number; // percent vs the previous 30 days
  expenseChange: number; // percent vs the previous 30 days
};

// Everything the child pages receive through <Outlet context={...} />.
// In a page, read it with: useOutletContext<LayoutOutletContext>()
export type LayoutOutletContext = {
  transactions: Transaction[];
  addTransaction: (transaction: NewTransaction) => Promise<boolean>;
  editTransaction: (
    id: string,
    transaction: EditTransaction,
  ) => Promise<boolean>;
  deleteTransaction: (id: string, type: TransactionType) => Promise<boolean>;
  refreshTransactions: () => Promise<void>;
  timeFrame: TimeFrame;
  setTimeFrame: (frame: TimeFrame) => void;
  lastUpdated: Date;
};

/* ---------- Constants ---------- */

// Icon shown next to each category
const CATEGORY_ICONS: Record<string, ReactNode> = {
  Food: <Utensils className="w-4 h-4" />,
  Housing: <Home className="w-4 h-4" />,
  Transport: <Car className="w-4 h-4" />,
  Shopping: <ShoppingCart className="w-4 h-4" />,
  Entertainment: <Gift className="w-4 h-4" />,
  Utilities: <Zap className="w-4 h-4" />,
  Healthcare: <Activity className="w-4 h-4" />,
  Salary: <ArrowUp className="w-4 h-4" />,
  Freelance: <CreditCard className="w-4 h-4" />,
  Savings: <PiggyBank className="w-4 h-4" />,
};

/* ---------- Helpers ---------- */

// Keeps only the transactions inside the chosen period
const filterTransactions = (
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
const safeArrayFromResponse = (body: ApiBody | undefined): ApiTransaction[] => {
  if (!body) return [];
  if (Array.isArray(body)) return body;
  // The income endpoint wraps its list in { income: [...] }
  return body.data ?? body.income ?? body.incomes ?? body.expenses ?? [];
};

// Turns an API object into the clean shape the UI uses
const normalizeTransaction = (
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

// Authorization header built from the saved token
const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Logs an error, showing the server's message for Axios errors
const logError = (label: string, err: unknown): void => {
  if (axios.isAxiosError(err)) {
    console.error(label, err.response?.data ?? err.message);
  } else {
    console.error(label, err);
  }
};

// Adds up the amounts of one transaction type
const sumByType = (list: Transaction[], type: TransactionType): number =>
  list.filter((t) => t.type === type).reduce((sum, t) => sum + t.amount, 0);

// Percent change from previous to current (0 when there is nothing to compare)
const percentChange = (current: number, previous: number): number =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : 0;

// Money formatting used across the cards
const formatMoney = (n: number): string =>
  n.toLocaleString("en-US", { maximumFractionDigits: 2 });

// Text rating for the savings rate card
const getSavingsRating = (rate: number): string =>
  rate > 30 ? "Excellent" : rate > 20 ? "Good" : "Needs improvement";

export default function Layout({ onLogout, user }: LayoutProps) {
  // true when the sidebar is shrunk to icons only
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("monthly");
  const [loading, setLoading] = useState<boolean>(false);
  const [showAllTransactions, setShowAllTransactions] =
    useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // Loads income and expenses, merges them, and sorts newest first
  const fetchTransactions = async (): Promise<void> => {
    // Without a token the API would answer 401, so skip the request
    if (!localStorage.getItem("token")) return;

    try {
      setLoading(true);
      const headers = getAuthHeaders();

      const [incomeRes, expenseRes] = await Promise.all([
        axios.get<ApiBody>(`${BASE_URL}/income/get`, { headers }),
        axios.get<ApiBody>(`${BASE_URL}/expense/get`, { headers }),
      ]);

      const incomes = safeArrayFromResponse(incomeRes.data).map((i) =>
        normalizeTransaction(i, "income"),
      );
      const expenses = safeArrayFromResponse(expenseRes.data).map((e) =>
        normalizeTransaction(e, "expense"),
      );

      const allTransactions = [...incomes, ...expenses].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      );

      setTransactions(allTransactions);
      setLastUpdated(new Date());
    } catch (err) {
      logError("Failed to fetch transactions", err);
    } finally {
      setLoading(false);
    }
  };

  // POST /income/add or /expense/add, then reload the list
  const addTransaction = async (
    transaction: NewTransaction,
  ): Promise<boolean> => {
    try {
      const endpoint =
        transaction.type === "income" ? "income/add" : "expense/add";
      await axios.post(`${BASE_URL}/${endpoint}`, transaction, {
        headers: getAuthHeaders(),
      });
      await fetchTransactions();
      return true;
    } catch (err) {
      logError("Failed to add transaction", err);
      throw err;
    }
  };

  // PUT /income/update/:id or /expense/update/:id, then reload the list
  const editTransaction = async (
    id: string,
    transaction: EditTransaction,
  ): Promise<boolean> => {
    try {
      const endpoint =
        transaction.type === "income" ? "income/update" : "expense/update";
      await axios.put(`${BASE_URL}/${endpoint}/${id}`, transaction, {
        headers: getAuthHeaders(),
      });
      await fetchTransactions();
      return true;
    } catch (err) {
      logError("Failed to edit transaction", err);
      throw err;
    }
  };

  // DELETE /income/delete/:id or /expense/delete/:id, then reload the list
  const deleteTransaction = async (
    id: string,
    type: TransactionType,
  ): Promise<boolean> => {
    try {
      const endpoint = type === "income" ? "income/delete" : "expense/delete";
      await axios.delete(`${BASE_URL}/${endpoint}/${id}`, {
        headers: getAuthHeaders(),
      });
      await fetchTransactions();
      return true;
    } catch (err) {
      logError("Failed to delete transaction", err);
      throw err;
    }
  };

  // Load the data once when the layout first appears
  useEffect(() => {
    void fetchTransactions();
  }, []);

  // Transactions inside the selected period (passed to the child pages)
  const filteredTransactions = useMemo(
    () => filterTransactions(transactions, timeFrame),
    [transactions, timeFrame],
  );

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

  // Label shown next to "Financial Overview"
  const timeFrameLabel: string = useMemo(
    () =>
      timeFrame === "daily"
        ? "Today"
        : timeFrame === "weekly"
          ? "This Week"
          : "This Month",
    [timeFrame],
  );

  // Data and actions shared with the child pages via <Outlet context>
  const outletContext: LayoutOutletContext = {
    transactions: filteredTransactions,
    addTransaction,
    editTransaction,
    deleteTransaction,
    refreshTransactions: fetchTransactions,
    timeFrame,
    setTimeFrame,
    lastUpdated,
  };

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

  // Show 4 recent transactions, or all of them after "View All"
  const displayedTransactions: Transaction[] = showAllTransactions
    ? transactions
    : transactions.slice(0, 4);

  // "+$1,200" or "-$300" for the balance card
  const savingsSign: string = stats.last30DaysSavings >= 0 ? "+" : "-";

  return (
    <div className={styles.layout.root}>
      {/* Top bar: logo, user menu, logout */}
      <Navbar user={user} onLogout={onLogout} />

      {/* Side menu */}
      <Sidebar
        user={user}
        isSidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
        onLogout={onLogout}
      />

      {/* All page content sits in one container that follows the sidebar width */}
      <main className={styles.layout.mainContainer(sidebarCollapsed)}>
        {/* Page header */}
        <div className={styles.header.container}>
          <div>
            <h1 className={styles.header.title}>Dashboard</h1>
            <p className={styles.header.subtitle}>Welcome Back!</p>
          </div>
        </div>

        {/* Stat cards */}
        <div className={styles.statCards.grid}>
          {/* Total balance (all time) */}
          <div className={styles.statCards.card}>
            <div className={styles.statCards.cardHeader}>
              <div>
                <p className={styles.statCards.cardTitle}>Total Balance</p>
                <p className={styles.statCards.cardValue}>
                  $ {formatMoney(stats.allTimeSavings)}
                </p>
              </div>
              <div className={styles.statCards.iconContainer("teal")}>
                <DollarSign className={styles.statCards.icon("teal")} />
              </div>
            </div>
            <p className={styles.statCards.cardFooter}>
              <span className="text-cyan-600 font-medium">
                {savingsSign}${formatMoney(Math.abs(stats.last30DaysSavings))}
              </span>{" "}
              last 30 days
            </p>
          </div>

          {/* Income in the last 30 days */}
          <div className={styles.statCards.card}>
            <div className={styles.statCards.cardHeader}>
              <div>
                <p className={styles.statCards.cardTitle}>Monthly income</p>
                <p className={styles.statCards.cardValue}>
                  $ {formatMoney(stats.last30DaysIncome)}
                </p>
              </div>
              <div className={styles.statCards.iconContainer("orange")}>
                <ArrowDown className={styles.statCards.icon("orange")} />
              </div>
            </div>
            <p className={styles.statCards.cardFooter}>
              <span
                className={`${styles.colors.expenseChange(stats.incomeChange)} font-medium`}>
                {stats.incomeChange > 0 ? "+" : ""}
                {stats.incomeChange}%
              </span>{" "}
              from last month
            </p>
          </div>

          {/* Savings rate */}
          <div className={styles.statCards.card}>
            <div className={styles.statCards.cardHeader}>
              <div>
                <p className={styles.statCards.cardTitle}>Saving rate</p>
                <p className={styles.statCards.cardValue}>
                  {stats.savingsRate}%
                </p>
              </div>
              <div className={styles.statCards.iconContainer("orange")}>
                <PiggyBank className={styles.statCards.icon("orange")} />
              </div>
            </div>
            <p className={styles.statCards.cardFooter}>
              {getSavingsRating(stats.savingsRate)} (last 30 days)
            </p>
          </div>
        </div>

        {/* Main two-column grid */}
        <div className={styles.grid.main}>
          {/* Left: the current page is rendered here */}
          <div className={styles.grid.leftColumn}>
            <div className={styles.cards.base}>
              <div className={styles.cards.header}>
                <h3 className={styles.cards.title}>
                  <TrendingUp className="w-6 h-6 text-cyan-500" />
                  Financial Overview
                </h3>
                <span className="text-sm text-gray-500 font-normal">
                  ({timeFrameLabel})
                </span>
              </div>
              {/* Only ONE Outlet: two would render the page twice */}
              <Outlet context={outletContext} />
            </div>
          </div>

          {/* Right: recent transactions and spending by category */}
          <div className={styles.grid.rightColumn}>
            {/* Recent transactions */}
            <div className={styles.cards.base}>
              <div className={styles.transactions.cardHeader}>
                <h3 className={styles.transactions.cardTitle}>
                  <Clock className="w-6 h-6 text-purple-500" />
                  Recent transactions
                </h3>
                <button
                  className={styles.transactions.refreshButton}
                  onClick={() => {
                    void fetchTransactions();
                  }}
                  aria-label="Refresh transactions"
                  disabled={loading}>
                  <RefreshCcw
                    className={styles.transactions.refreshIcon(loading)}
                  />
                </button>
              </div>

              <div className={styles.transactions.dataStackingInfo}>
                <Info className={styles.transactions.dataStackingIcon} />
                <span>Transactions are stacked by date</span>
              </div>

              <div className={styles.transactions.listContainer}>
                {displayedTransactions.map((transaction) => {
                  const { id, type, category, description, date, amount } =
                    transaction;
                  return (
                    <div
                      key={id}
                      className={styles.transactions.transactionItem}>
                      <div className="flex items-center gap-1 md:gap-4 lg:gap-5">
                        <div
                          className={`p-2 rounded-lg ${styles.colors.transaction.bg(type)}`}>
                          {CATEGORY_ICONS[category] || (
                            <DollarSign className={styles.transactions.icon} />
                          )}
                        </div>
                        <div className={styles.transactions.details}>
                          <p className={styles.transactions.description}>
                            {description}
                          </p>
                          <p className={styles.transactions.meta}>
                            {/* toLocaleDateString must be CALLED with () */}
                            {new Date(date).toLocaleDateString()}
                            <span className="ml-2 capitalize">{category}</span>
                          </p>
                        </div>
                      </div>
                      <span className={styles.colors.transaction.text(type)}>
                        {type === "income" ? "+" : "-"}${formatMoney(amount)}
                      </span>
                    </div>
                  );
                })}

                {transactions.length === 0 ? (
                  <div className={styles.transactions.emptyState}>
                    <div className={styles.transactions.emptyIconContainer}>
                      <Clock className={styles.transactions.emptyIcon} />
                    </div>
                    <p className={styles.transactions.emptyText}>
                      No recent transactions
                    </p>
                  </div>
                ) : (
                  <div className={styles.transactions.viewAllContainer}>
                    <button
                      onClick={() => setShowAllTransactions((prev) => !prev)}
                      className={styles.transactions.viewAllButton}>
                      {showAllTransactions ? (
                        <>
                          <ChevronUp className="w-5 h-5" /> Show less
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-5 h-5" /> View All
                          Transactions ({transactions.length})
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Spending by category */}
            <div className={styles.cards.base}>
              <h3 className={styles.categories.title}>
                <PieChart className={styles.categories.titleIcon} />
                Spending by category
              </h3>

              <div className={styles.categories.list}>
                {/* Parentheses (not braces) so each row is actually returned */}
                {topCategories.map(([category, amount]) => (
                  <div
                    key={category}
                    className={styles.categories.categoryItem}>
                    <div className="flex items-center gap-3">
                      <div className={styles.categories.categoryIconContainer}>
                        {CATEGORY_ICONS[category] || (
                          <DollarSign
                            className={styles.categories.categoryIcon}
                          />
                        )}
                      </div>
                      <span className={styles.categories.categoryName}>
                        {category}
                      </span>
                    </div>
                    <span className={styles.categories.categoryAmount}>
                      ${formatMoney(amount)}
                    </span>
                  </div>
                ))}
              </div>

              {/* All-time totals */}
              <div className={styles.categories.summaryContainer}>
                <div className={styles.categories.summaryGrid}>
                  <div className={styles.categories.summaryIncomeCard}>
                    <p className={styles.categories.summaryTitle}>
                      Total Income
                    </p>
                    <p className={styles.categories.summaryValue}>
                      ${formatMoney(stats.allTimeIncome)}
                    </p>
                  </div>
                  <div className={styles.categories.summaryExpenseCard}>
                    <p className={styles.categories.summaryTitle}>
                      Total Expense
                    </p>
                    <p className={styles.categories.summaryValue}>
                      ${formatMoney(stats.allTimeExpenses)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
