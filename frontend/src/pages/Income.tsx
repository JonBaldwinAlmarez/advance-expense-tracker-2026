import { useCallback, useEffect, useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Plus,
  DollarSign,
  Download,
  Eye,
  Calendar,
  TrendingUp,
  Filter,
  BarChart2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from "recharts";
import axios from "axios";
import AddTransactions, {
  type TransactionForm,
} from "../components/AddTransactions";
import FinancialCard from "../components/FinancialCard";
import {
  generateChartPoints,
  getTimeFrameRange,
  type ChartPoint,
  type ChartTimeFrame,
  type TimeFrameRange,
} from "../services/calculationFunction";
import { INCOME_COLORS, CATEGORY_ICONS_Inc } from "../assets/color";
import { incomeStyles as styles } from "../assets/dummyStyles";
import { BASE_URL } from "../config/api";
import type { LayoutOutletContext, Transaction } from "../types/transaction";

type IncomeOverview = {
  totalIncome: number;
  averageIncome: number;
  numberOfTransactions: number;
};

type IncomeOverviewResponse = {
  success: boolean;
  data?: Partial<IncomeOverview>;
};

type EditIncomeForm = {
  description: string;
  amount: string;
};

type ChartDataPoint = ChartPoint & {
  income: number;
};

const INCOME_TIME_FRAMES: ChartTimeFrame[] = [
  "daily",
  "weekly",
  "monthly",
  "yearly",
];

type IncomeChartProps = {
  chartData: ChartDataPoint[];
  timeFrame: ChartTimeFrame;
  timeFrameRange: TimeFrameRange;
};

type FilterSectionProps = {
  filter: string;
  setFilter: Dispatch<SetStateAction<string>>;
  handleExport: () => void;
};

type IncomeTransactionItemProps = {
  transaction: Transaction;
  isEditing: boolean;
  editForm: EditIncomeForm;
  setEditForm: Dispatch<SetStateAction<EditIncomeForm>>;
  onEdit: () => void;
  onSave: () => Promise<void>;
  onCancel: () => void;
  onDelete: () => Promise<void>;
};

function getServerErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

function isChartTimeFrame(value: string): value is ChartTimeFrame {
  return INCOME_TIME_FRAMES.some((frame) => frame === value);
}

function toIsoWithClientTime(dateValue: string): string {
  if (!dateValue) {
    return new Date().toISOString();
  }

  // Date inputs have no time component, so preserve the current local time.
  if (dateValue.length === 10) {
    const now = new Date();
    const hhmmss = now.toTimeString().slice(0, 8);
    const date = new Date(`${dateValue}T${hhmmss}`);
    if (Number.isNaN(date.getTime())) {
      throw new Error("Invalid income date");
    }
    return date.toISOString();
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid income date");
  }
  return date.toISOString();
}

function IncomeChart({
  chartData,
  timeFrame,
  timeFrameRange,
}: IncomeChartProps) {
  return (
    <div className={styles.chartContainer}>
      <div className={styles.chartHeaderContainer}>
        <h3 className={styles.chartTitle}>
          <BarChart2 className="w-5 h-5 text-teal-500" />
          Income Trend
          <span className="text-sm text-gray-500 font-normal">
            {" "}
            ({timeFrameRange.label})
          </span>
        </h3>
      </div>
      <div className={styles.chartHeight}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis tickFormatter={(value: number) => `$${value}`} />
            <Tooltip
              contentStyle={styles.tooltipContent}
              formatter={(value) => [
                `$${Number(value).toLocaleString()}`,
                "Income",
              ]}
            />
            <ReferenceLine y={0} stroke="#9ca3af" />
            <Bar dataKey="income" name="Income" radius={[4, 4, 0, 0]}>
              {chartData.map((point, index) => (
                <Cell
                  key={`${timeFrame}-${point.label}-${index}`}
                  fill={
                    point.isCurrent
                      ? INCOME_COLORS[0]
                      : INCOME_COLORS[index % INCOME_COLORS.length]
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function FilterSection({
  filter,
  setFilter,
  handleExport,
}: FilterSectionProps) {
  return (
    <div className={styles.filterContainer}>
      <div className="relative">
        <Filter className={styles.filterIcon} />
        <select
          aria-label="Filter income transactions"
          className={styles.filterSelect}
          value={filter}
          onChange={(event) => setFilter(event.target.value)}>
          <option value="all">All income</option>
          <option value="month">This month</option>
          <option value="year">This year</option>
          <option value="Salary">Salary</option>
          <option value="Freelance">Freelance</option>
          <option value="Investment">Investment</option>
          <option value="Bonus">Bonus</option>
          <option value="Other">Other</option>
        </select>
      </div>
      <button
        type="button"
        className={styles.exportButton}
        onClick={handleExport}>
        <Download size={16} />
        Export
      </button>
    </div>
  );
}

function IncomeTransactionItem({
  transaction,
  isEditing,
  editForm,
  setEditForm,
  onEdit,
  onSave,
  onCancel,
  onDelete,
}: IncomeTransactionItemProps) {
  if (isEditing) {
    return (
      <form
        className="grid gap-3 rounded-lg border border-gray-200 p-3 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void onSave();
        }}>
        <label className="text-sm text-gray-600">
          Description
          <input
            className={styles.filterSelect}
            value={editForm.description}
            onChange={(event) =>
              setEditForm((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
            required
          />
        </label>
        <label className="text-sm text-gray-600">
          Amount
          <input
            className={styles.filterSelect}
            type="number"
            min="0.01"
            step="0.01"
            value={editForm.amount}
            onChange={(event) =>
              setEditForm((current) => ({
                ...current,
                amount: event.target.value,
              }))
            }
            required
          />
        </label>
        <div className="flex gap-2">
          <button className={styles.addButton} type="submit">
            Save
          </button>
          <button
            className={styles.exportButton}
            type="button"
            onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  const categoryIcon =
    CATEGORY_ICONS_Inc[
      transaction.category as keyof typeof CATEGORY_ICONS_Inc
    ];

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-gray-100 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className={styles.iconGreen}>
          {categoryIcon ?? <DollarSign className={styles.textGreen} />}
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium text-gray-800">
            {transaction.description}
          </p>
          <p className="text-sm text-gray-500">
            {new Date(transaction.date).toLocaleDateString()} ·{" "}
            {transaction.category}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <span className="font-semibold text-teal-700">
          ${transaction.amount.toLocaleString()}
        </span>
        <button
          type="button"
          className={styles.exportButton}
          onClick={onEdit}>
          Edit
        </button>
        <button
          type="button"
          className={styles.exportButton}
          onClick={() => void onDelete()}>
          Delete
        </button>
      </div>
    </div>
  );
}

export default function Income() {
  // Layout owns shared transaction data and supplies it to child routes.
  const {
    transactions: outletTransactions = [],
    timeFrame,
    setTimeFrame,
    refreshTransactions,
  } = useOutletContext<LayoutOutletContext>();

  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState<boolean>(false);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState<boolean>(false);
  const [overview, setOverview] = useState<IncomeOverview>({
    totalIncome: 0,
    averageIncome: 0,
    numberOfTransactions: 0,
  });

  const [newTransaction, setNewTransaction] = useState<TransactionForm>({
    date: new Date().toISOString().split("T")[0],
    description: "",
    amount: "",
    type: "income",
    category: "Salary",
  });
  const [editForm, setEditForm] = useState<EditIncomeForm>({
    description: "",
    amount: "",
  });

  const getAuthHeaders = useCallback((): Record<string, string> => {
    const token =
      localStorage.getItem("token") ?? sessionStorage.getItem("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const timeFrameRange = useMemo(
    () => getTimeFrameRange(timeFrame),
    [timeFrame],
  );
  const chartPoints = useMemo(
    () => generateChartPoints(timeFrame),
    [timeFrame],
  );

  const isDateInRange = useCallback(
    (date: string, start: Date, end: Date): boolean => {
      const transactionDate = new Date(date);
      const startDate = new Date(start);
      const endDate = new Date(end);

      transactionDate.setHours(0, 0, 0, 0);
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);

      return transactionDate >= startDate && transactionDate <= endDate;
    },
    [],
  );

  const incomeTransactions = useMemo(
    () =>
      (outletTransactions || [])
        .filter((transaction) => transaction.type === "income")
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [outletTransactions],
  );

  const timeFrameTransactions = useMemo(
    () =>
      incomeTransactions.filter((t) =>
        isDateInRange(t.date, timeFrameRange.start, timeFrameRange.end),
      ),
    [incomeTransactions, timeFrameRange, isDateInRange],
  );

  const filteredTransactions = useMemo(() => {
    if (filter === "all") return timeFrameTransactions;

    return timeFrameTransactions.filter((transaction) => {
      if (filter === "month" || filter === "year") {
        const transDate = new Date(transaction.date);
        if (filter === "month") {
          return (
            transDate.getMonth() === timeFrameRange.start.getMonth() &&
            transDate.getFullYear() === timeFrameRange.start.getFullYear()
          );
        }
        if (filter === "year") {
          return transDate.getFullYear() === timeFrameRange.start.getFullYear();
        }
      }
      return transaction.category.toLowerCase() === filter.toLowerCase();
    });
  }, [timeFrameTransactions, filter, timeFrameRange]);

  const chartData = useMemo<ChartDataPoint[]>(() => {
    const data: ChartDataPoint[] = chartPoints.map((point) => ({
      ...point,
      income: 0,
    }));

    filteredTransactions.forEach((transaction: Transaction) => {
      const transDate = new Date(transaction.date);
      const point = data.find((d) =>
        timeFrame === "daily"
          ? d.hour === transDate.getHours()
          : timeFrame === "yearly"
            ? d.date.getMonth() === transDate.getMonth()
            : d.date.getDate() === transDate.getDate() &&
              d.date.getFullYear() === transDate.getFullYear() &&
              d.date.getMonth() === transDate.getMonth(),
      );
      if (point) {
        point.income += Math.round(Number(transaction.amount));
      }
    });

    return data;
  }, [filteredTransactions, chartPoints, timeFrame]);

  const fetchOverview = useCallback(
    async (range: ChartTimeFrame = timeFrame): Promise<IncomeOverview | null> => {
      try {
        const res = await axios.get<IncomeOverviewResponse>(
          `${BASE_URL}/income/overview`,
          {
            headers: getAuthHeaders(),
            params: { range },
          },
        );

        if (!res.data.success || !res.data.data) {
          console.error("Income overview response did not contain data.");
          return null;
        }

        return {
          totalIncome: res.data.data.totalIncome ?? 0,
          averageIncome: res.data.data.averageIncome ?? 0,
          numberOfTransactions: res.data.data.numberOfTransactions ?? 0,
        };
      } catch (error: unknown) {
        console.error("Failed to fetch overview:", error);
        return null;
      }
    },
    [timeFrame, getAuthHeaders],
  );

  useEffect(() => {
    let active = true;
    void fetchOverview(timeFrame).then((nextOverview) => {
      if (active && nextOverview) {
        setOverview(nextOverview);
      }
    });

    return () => {
      active = false;
    };
  }, [fetchOverview, timeFrame]);

  const totalIncome = useMemo(
    () =>
      overview.totalIncome ??
      filteredTransactions.reduce(
        (sum, transaction) =>
          sum + Math.round(Number(transaction.amount || 0)),
        0,
      ),
    [overview.totalIncome, filteredTransactions],
  );

  const averageIncome = useMemo(
    () =>
      overview.averageIncome
        ? Math.round(overview.averageIncome)
        : filteredTransactions.length
          ? Math.round(
              filteredTransactions.reduce(
                (sum, transaction) =>
                  sum + Math.round(Number(transaction.amount || 0)),
                0,
              ) / filteredTransactions.length,
            )
          : 0,
    [overview.averageIncome, filteredTransactions],
  );

  const transactionsCount = useMemo(
    () => overview.numberOfTransactions ?? filteredTransactions.length,
    [overview.numberOfTransactions, filteredTransactions],
  );

  const handleAddTransaction = useCallback(async (): Promise<void> => {
    if (!newTransaction.description || !newTransaction.amount) return;

    try {
      setLoading(true);

      const payload = {
        description: newTransaction.description.trim(),
        amount: parseFloat(newTransaction.amount),
        category: newTransaction.category,
        date: toIsoWithClientTime(newTransaction.date),
      };

      await axios.post(`${BASE_URL}/income/add`, payload, {
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      });
      await refreshTransactions();
      const nextOverview = await fetchOverview(timeFrame);
      if (nextOverview) setOverview(nextOverview);

      setNewTransaction({
        date: new Date().toISOString().split("T")[0],
        description: "",
        amount: "",
        type: "income",
        category: "Salary",
      });
      setShowModal(false);
    } catch (error: unknown) {
      console.error("Add income error:", error);
      alert(getServerErrorMessage(error, "Server error while adding income."));
    } finally {
      setLoading(false);
    }
  }, [
    newTransaction,
    getAuthHeaders,
    refreshTransactions,
    fetchOverview,
    timeFrame,
  ]);

  const handleEditTransaction = useCallback(async (): Promise<void> => {
    if (!editingId || !editForm.description || !editForm.amount) return;

    try {
      setLoading(true);

      const payload = {
        description: editForm.description.trim(),
        amount: parseFloat(editForm.amount),
      };

      await axios.put(`${BASE_URL}/income/update/${editingId}`, payload, {
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      });

      await refreshTransactions();
      const nextOverview = await fetchOverview(timeFrame);
      if (nextOverview) setOverview(nextOverview);

      setEditingId(null);
    } catch (error: unknown) {
      console.error("Update income error:", error);
      alert(getServerErrorMessage(error, "Server error while updating income."));
    } finally {
      setLoading(false);
    }
  }, [
    editingId,
    editForm,
    getAuthHeaders,
    refreshTransactions,
    fetchOverview,
    timeFrame,
  ]);

  const handleDeleteTransaction = useCallback(
    async (id: string): Promise<void> => {
      if (!id) return;
      if (!window.confirm("Are you sure you want to delete this income?"))
        return;

      try {
        setLoading(true);
        await axios.delete(`${BASE_URL}/income/delete/${id}`, {
          headers: getAuthHeaders(),
        });

        await refreshTransactions();
        const nextOverview = await fetchOverview(timeFrame);
        if (nextOverview) setOverview(nextOverview);
      } catch (error: unknown) {
        console.error("Delete income error:", error);
        alert(getServerErrorMessage(error, "Server error while deleting income."));
      } finally {
        setLoading(false);
      }
    },
    [getAuthHeaders, refreshTransactions, fetchOverview, timeFrame],
  );

  const handleExport = useCallback(async (): Promise<void> => {
    try {
      const res = await axios.get<Blob>(`${BASE_URL}/income/download`, {
        headers: getAuthHeaders(),
        responseType: "blob",
      });

      const contentType = res.headers["content-type"];
      const blob = new Blob([res.data], {
        type:
          typeof contentType === "string"
            ? contentType
            : "application/octet-stream",
      });
      const disposition = res.headers["content-disposition"];
      let filename = "income_details.xlsx";
      if (typeof disposition === "string") {
        const match = disposition.match(/filename="?(.+)"?/);
        if (match && match[1]) filename = match[1];
      }
      const link = document.createElement("a");
      const downloadUrl = window.URL.createObjectURL(blob);
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);
    } catch (error: unknown) {
      console.error("Export error:", error);
      alert(getServerErrorMessage(error, "Failed to export income."));
    }
  }, [getAuthHeaders]);

  const handleStartEditing = useCallback((transaction: Transaction): void => {
    setEditingId(transaction.id);
    setEditForm({
      description: transaction.description,
      amount: String(transaction.amount),
    });
  }, []);

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerContainer}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.headerTitle}>Income Overview</h1>
            <p className={styles.headerSubtitle}>
              Track and manage your income sources
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className={styles.addButton}
            disabled={loading}>
            <Plus size={18} className="md:size-5" />{" "}
            {loading ? "Processing..." : "Add Income"}
          </button>
        </div>

        <div className={styles.timeFrameContainer}>
          <label className="sr-only" htmlFor="income-time-frame">
            Income time frame
          </label>
          <select
            id="income-time-frame"
            className={styles.filterSelect}
            value={timeFrame}
            onChange={(event) => {
              const nextTimeFrame = event.target.value;
              if (isChartTimeFrame(nextTimeFrame)) {
                setTimeFrame(nextTimeFrame);
              }
            }}>
            {INCOME_TIME_FRAMES.map((frame) => (
              <option key={frame} value={frame}>
                {frame.charAt(0).toUpperCase() + frame.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.summaryGrid}>
        <FinancialCard
          icon={
            <div className={styles.iconGreen}>
              <DollarSign
                className={`w-4 h-4 md:w-5 md:h-5 ${styles.textGreen}`}
              />
            </div>
          }
          label="Total Income"
          additionalContent={
            <>
              ${Number(totalIncome || 0).toLocaleString()}
              <div className="mt-2 flex items-center text-xs text-gray-500">
                <Calendar className="mr-1 h-3 w-3" /> {timeFrameRange.label}
              </div>
            </>
          }
        />

        <FinancialCard
          icon={
            <div className={styles.iconBlue}>
              <BarChart2
                className={`w-4 h-4 md:w-5 md:h-5 ${styles.textBlue}`}
              />
            </div>
          }
          label="Average Income"
          additionalContent={
            <>
              ${Number(averageIncome || 0).toLocaleString()}
              <div className="mt-2 flex items-center text-xs text-gray-500">
                <Calendar className="mr-1 h-3 w-3" /> {transactionsCount}{" "}
                transactions
              </div>
            </>
          }
        />

        <FinancialCard
          icon={
            <div className={styles.iconPurple}>
              <TrendingUp
                className={`w-4 h-4 md:w-5 md:h-5 ${styles.textPurple}`}
              />
            </div>
          }
          label="Transactions"
          additionalContent={
            <>
              {transactionsCount}
              <div className="mt-2 flex items-center text-xs text-gray-500">
                <Calendar className="mr-1 h-3 w-3" />
                {filter === "all" ? "All records" : "Filtered records"}
              </div>
            </>
          }
        />
      </div>

      <IncomeChart
        chartData={chartData}
        timeFrame={timeFrame}
        timeFrameRange={timeFrameRange}
      />

      <div className={styles.listContainer}>
        <div className={styles.header}>
          <h3 className={styles.sectionTitle}>
            <DollarSign className="w-5 h-5 md:w-6 md:h-6 text-green-500" />
            Income Transactions
            <span className="text-sm text-gray-500 font-normal">
              {" "}
              ({timeFrameRange.label})
            </span>
          </h3>

          <FilterSection
            filter={filter}
            setFilter={setFilter}
            handleExport={handleExport}
          />
        </div>

        <div className={styles.transactionList}>
          {filteredTransactions
            .slice(0, showAll ? filteredTransactions.length : 8)
            .map((transaction) => (
              <IncomeTransactionItem
                key={transaction.id}
                transaction={transaction}
                isEditing={editingId === transaction.id}
                editForm={editForm}
                setEditForm={setEditForm}
                onEdit={() => handleStartEditing(transaction)}
                onSave={handleEditTransaction}
                onCancel={() => setEditingId(null)}
                onDelete={() => handleDeleteTransaction(transaction.id)}
              />
            ))}

          {!showAll && filteredTransactions.length > 8 && (
            <button
              onClick={() => setShowAll(true)}
              className={styles.viewAllButton}>
              <Eye size={18} /> View All {filteredTransactions.length}{" "}
              Transactions
            </button>
          )}

          {filteredTransactions.length === 0 && (
            <div className={styles.emptyStateContainer}>
              <div className={styles.emptyStateIcon}>
                <DollarSign className="w-6 h-6 md:w-8 md:h-8 text-green-400" />
              </div>
              <p className={styles.emptyStateText}>
                No income transactions found
              </p>
              <p className={styles.emptyStateSubtext}>
                {filter === "all"
                  ? "You haven't recorded any income yet"
                  : `No ${filter} transactions found`}
              </p>
              <button
                onClick={() => setShowModal(true)}
                className={styles.emptyStateButton}>
                <Plus size={16} className="md:size-5" /> Add Income
              </button>
            </div>
          )}
        </div>
      </div>

      <AddTransactions
        showModal={showModal}
        setShowModal={setShowModal}
        newTransaction={newTransaction}
        setNewTransaction={setNewTransaction}
        handleAddTransaction={handleAddTransaction}
        type="income"
        title="Add New Income"
        buttonText="Add Income"
        categories={["Salary", "Freelance", "Investment", "Bonus", "Other"]}
        color="cyan"
      />
    </div>
  );
}
