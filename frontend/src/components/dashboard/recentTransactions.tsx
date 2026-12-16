import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  DollarSign,
  Info,
  RefreshCcw,
} from "lucide-react";
import { styles } from "../../assets/dummyStyles";
import { CATEGORY_ICONS } from "../../constants/categoryIcons";
import { formatMoney } from "../../utils/format";
import type { Transaction } from "../../types/transaction";

type RecentTransactionsProps = {
  transactions: Transaction[];
  loading: boolean;
  onRefresh: () => void;
};

// The "Recent transactions" card with a show-more toggle
export default function RecentTransactions({
  transactions,
  loading,
  onRefresh,
}: RecentTransactionsProps) {
  // UI state that only this card cares about stays inside this card
  const [showAll, setShowAll] = useState<boolean>(false);

  // Show 4 recent transactions, or all of them after "View All"
  const displayed: Transaction[] = showAll
    ? transactions
    : transactions.slice(0, 4);

  return (
    <div className={styles.cards.base}>
      <div className={styles.transactions.cardHeader}>
        <h3 className={styles.transactions.cardTitle}>
          <Clock className="w-6 h-6 text-purple-500" />
          Recent transactions
        </h3>
        <button
          className={styles.transactions.refreshButton}
          onClick={onRefresh}
          aria-label="Refresh transactions"
          disabled={loading}>
          <RefreshCcw className={styles.transactions.refreshIcon(loading)} />
        </button>
      </div>

      <div className={styles.transactions.dataStackingInfo}>
        <Info className={styles.transactions.dataStackingIcon} />
        <span>Transactions are stacked by date</span>
      </div>

      <div className={styles.transactions.listContainer}>
        {displayed.map(({ id, type, category, description, date, amount }) => (
          <div key={id} className={styles.transactions.transactionItem}>
            <div className="flex items-center gap-1 md:gap-4 lg:gap-5">
              <div
                className={`p-2 rounded-lg ${styles.colors.transaction.bg(type)}`}>
                {CATEGORY_ICONS[category] || (
                  <DollarSign className={styles.transactions.icon} />
                )}
              </div>
              <div className={styles.transactions.details}>
                <p className={styles.transactions.description}>{description}</p>
                <p className={styles.transactions.meta}>
                  {new Date(date).toLocaleDateString()}
                  <span className="ml-2 capitalize">{category}</span>
                </p>
              </div>
            </div>
            <span className={styles.colors.transaction.text(type)}>
              {type === "income" ? "+" : "-"}${formatMoney(amount)}
            </span>
          </div>
        ))}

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
              onClick={() => setShowAll((prev) => !prev)}
              className={styles.transactions.viewAllButton}>
              {showAll ? (
                <>
                  <ChevronUp className="w-5 h-5" /> Show less
                </>
              ) : (
                <>
                  <ChevronDown className="w-5 h-5" /> View All Transactions (
                  {transactions.length})
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
