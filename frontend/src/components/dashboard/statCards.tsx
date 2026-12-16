import { ArrowDown, DollarSign, PiggyBank } from "lucide-react";
import { styles } from "../../assets/dummyStyles";
import { formatMoney, getSavingsRating } from "../../utils/format";
import type { Stats } from "../../types/transaction";

type StatCardsProps = {
  stats: Stats;
};

// The three summary cards at the top of the dashboard
export default function StatCards({ stats }: StatCardsProps) {
  // "+$1,200" or "-$300" for the balance card
  const savingsSign: string = stats.last30DaysSavings >= 0 ? "+" : "-";

  return (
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
            <p className={styles.statCards.cardValue}>{stats.savingsRate}%</p>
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
  );
}
