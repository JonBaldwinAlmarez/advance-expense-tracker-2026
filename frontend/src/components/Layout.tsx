import { useMemo, useState } from "react";
import { Outlet } from "react-router-dom";
import { TrendingUp } from "lucide-react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import StatCards from "./dashboard/StatCards";
import RecentTransactions from "./dashboard/RecentTransactions";
import SpendingByCategory from "./dashboard/SpendingByCategory";
import { useTransactions } from "../hooks/useTransactions";
import { useDashboardStats } from "../hooks/useDashboardStats";
import { filterTransactions, getTimeFrameLabel } from "../utils/transactions";
import { styles } from "../assets/dummyStyles";
import type { User } from "../types/user";
import type { LayoutOutletContext, TimeFrame } from "../types/transaction";

// Props passed in by App
type LayoutProps = {
  user: User | null; // null means "not logged in"
  onLogout: () => void;
};

// Layout only COMPOSES pieces: it owns no fetching and no maths.
export default function Layout({ onLogout, user }: LayoutProps) {
  // true when the sidebar is shrunk to icons only
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("monthly");

  // Data and actions (see hooks/useTransactions.ts)
  const {
    transactions,
    loading,
    lastUpdated,
    fetchTransactions,
    addTransaction,
    editTransaction,
    deleteTransaction,
  } = useTransactions();

  // Derived numbers (see hooks/useDashboardStats.ts)
  const { stats, topCategories } = useDashboardStats(transactions);

  // Transactions inside the selected period (passed to the child pages)
  const filteredTransactions = useMemo(
    () => filterTransactions(transactions, timeFrame),
    [transactions, timeFrame],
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

  return (
    <div className={styles.layout.root}>
      <Navbar user={user} onLogout={onLogout} />

      <Sidebar
        user={user}
        isSidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
        onLogout={onLogout}
      />

      {/* All page content sits in one container that follows the sidebar width */}
      <main className={styles.layout.mainContainer(sidebarCollapsed)}>
        <div className={styles.header.container}>
          <div>
            <h1 className={styles.header.title}>Dashboard</h1>
            <p className={styles.header.subtitle}>Welcome Back!</p>
          </div>
        </div>

        <StatCards stats={stats} />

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
                  ({getTimeFrameLabel(timeFrame)})
                </span>
              </div>
              <Outlet context={outletContext} />
            </div>
          </div>

          {/* Right: side cards */}
          <div className={styles.grid.rightColumn}>
            <RecentTransactions
              transactions={transactions}
              loading={loading}
              onRefresh={() => {
                void fetchTransactions();
              }}
            />
            <SpendingByCategory
              topCategories={topCategories}
              totalIncome={stats.allTimeIncome}
              totalExpenses={stats.allTimeExpenses}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
