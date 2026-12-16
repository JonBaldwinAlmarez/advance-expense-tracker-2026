import { DollarSign, PieChart } from "lucide-react";
import { styles } from "../../assets/dummyStyles";
import { CATEGORY_ICONS } from "../../constants/categoryIcons";
import { formatMoney } from "../../utils/format";

type SpendingByCategoryProps = {
  topCategories: [string, number][]; // [category, total] pairs, biggest first
  totalIncome: number;
  totalExpenses: number;
};

// The "Spending by category" card with all-time totals
export default function SpendingByCategory({
  topCategories,
  totalIncome,
  totalExpenses,
}: SpendingByCategoryProps) {
  return (
    <div className={styles.cards.base}>
      <h3 className={styles.categories.title}>
        <PieChart className={styles.categories.titleIcon} />
        Spending by category
      </h3>

      <div className={styles.categories.list}>
        {topCategories.map(([category, amount]) => (
          <div key={category} className={styles.categories.categoryItem}>
            <div className="flex items-center gap-3">
              <div className={styles.categories.categoryIconContainer}>
                {CATEGORY_ICONS[category] || (
                  <DollarSign className={styles.categories.categoryIcon} />
                )}
              </div>
              <span className={styles.categories.categoryName}>{category}</span>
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
            <p className={styles.categories.summaryTitle}>Total Income</p>
            <p className={styles.categories.summaryValue}>
              ${formatMoney(totalIncome)}
            </p>
          </div>
          <div className={styles.categories.summaryExpenseCard}>
            <p className={styles.categories.summaryTitle}>Total Expense</p>
            <p className={styles.categories.summaryValue}>
              ${formatMoney(totalExpenses)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
