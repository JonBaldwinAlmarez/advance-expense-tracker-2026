/* All shared transaction types live here, so every layer imports from one place. */

export type TransactionType = "income" | "expense";

// Period used to filter the transaction list
export type TimeFrame = "daily" | "weekly" | "monthly" | "yearly";

// One income or expense exactly as the API sends it (fields vary by endpoint)
export type ApiTransaction = {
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
export type ApiBody =
  | ApiTransaction[]
  | {
      data?: ApiTransaction[];
      income?: ApiTransaction[];
      incomes?: ApiTransaction[];
      expenses?: ApiTransaction[];
    };

// One income or expense after we clean it up for the UI
export type Transaction = {
  id: string;
  description: string;
  amount: number;
  date: string; // ISO date string
  category: string;
  type: TransactionType;
  raw: ApiTransaction; // the original API object
};

// Body sent when adding a transaction
export type NewTransaction = {
  type: TransactionType;
  description: string;
  amount: number;
  category: string;
  date: string;
};

// Body sent when editing a transaction (the API updates these two fields)
export type EditTransaction = {
  type: TransactionType;
  description: string;
  amount: number;
};

// Numbers shown in the stat cards
export type Stats = {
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

// Everything child pages receive through <Outlet context={...} />.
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
