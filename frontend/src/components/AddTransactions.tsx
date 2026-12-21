import type { ChangeEvent, Dispatch, FormEvent, SetStateAction } from "react";
import { X } from "lucide-react";
import { modalStyles } from "../assets/dummyStyles";
import type { TransactionType } from "../types/transaction";

/* ---------- Types ---------- */

// The values of the form. Inputs always give strings, so amount is a string
// here and the parent converts it with Number() when it sends it to the API.
export type TransactionForm = {
  description: string;
  amount: string;
  category: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
};

// Only the color themes that exist in modalStyles.colorClasses
type ModalColor = keyof typeof modalStyles.colorClasses; // "cyan" | "blue"

type AddProps = {
  showModal: boolean; // the modal renders nothing when false
  setShowModal: (show: boolean) => void;
  newTransaction: TransactionForm;
  setNewTransaction: Dispatch<SetStateAction<TransactionForm>>; // useState setter
  handleAddTransaction: (e: FormEvent<HTMLFormElement>) => void; // form submit
  type?: "both" | TransactionType; // "both" shows the income/expense toggle
  title?: string;
  buttonText?: string;
  categories?: string[];
  color?: ModalColor;
};

// Default category list (used when the parent doesn't pass one)
const DEFAULT_CATEGORIES: string[] = [
  "Food",
  "Housing",
  "Transport",
  "Shopping",
  "Entertainment",
  "Utilities",
  "Healthcare",
  "Salary",
  "Freelance",
  "Investments",
  "Bonus",
  "Other",
];

// Formats a Date as YYYY-MM-DD in the user's LOCAL time zone.
// (toISOString() uses UTC, which gives yesterday's date early in the morning
// for users ahead of UTC, such as the Philippines.)
const toLocalISODate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

export default function AddTransactions({
  showModal,
  setShowModal,
  newTransaction,
  setNewTransaction,
  handleAddTransaction,
  type = "both",
  title = "Add New Transaction",
  buttonText = "Add Transaction",
  categories = DEFAULT_CATEGORIES,
  color = "cyan",
}: AddProps) {
  // Render nothing while the modal is closed
  if (!showModal) return null;

  // Allowed dates: from January 1st of this year up to today
  const today = new Date();
  const currentDate: string = toLocalISODate(today);
  const minDate: string = `${today.getFullYear()}-01-01`;

  // Button and focus-ring classes for the chosen color theme
  const colorClass = modalStyles.colorClasses[color];

  // One handler for every text, number, select, and date field.
  // Each field's `name` matches a key of TransactionForm.
  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ): void => {
    const { name, value } = e.target;
    setNewTransaction((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className={modalStyles.overlay}>
      <div className={modalStyles.modalContainer}>
        <div className={modalStyles.modalHeader}>
          <h3 className={modalStyles.modalTitle}>{title}</h3>
          <button
            onClick={() => setShowModal(false)}
            className={modalStyles.closeButton}>
            <X size={24} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddTransaction();
          }}>
          <div className={modalStyles.form}>
            <div>
              <label className={modalStyles.label}>Description</label>
              <input
                type="text"
                className={modalStyles.input(colorClass.ring)}
                value={newTransaction.description}
                onChange={(e) => {
                  setNewTransaction((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }));
                }}
                placeholder={
                  type === "both"
                    ? "Salary, Funds, etc."
                    : "Groceries, Rent, etc"
                }
              />
            </div>
            <div>
              <label className={modalStyles.label}>Amount</label>
              <input
                type="number"
                className={modalStyles.input(colorClass.ring)}
                value={newTransaction.amount}
                onChange={(e) => {
                  setNewTransaction((prev) => ({
                    ...prev,
                    amount: e.target.value,
                  }));
                }}
                placeholder="0.00"
                required
              />
            </div>
            {type === "both" && (
              <div>
                <label className={modalStyles.label}>Type</label>
                <div className={modalStyles.typeButtonContainer}>
                  <button
                    type="button"
                    className={modalStyles.typeButton(
                      newTransaction.type === "income",
                      modalStyles.colorClasses.cyan.typeButtonSelected,
                    )}
                    onClick={() =>
                      setNewTransaction((prev) => ({ ...prev, type: "income" }))
                    }>
                    Income
                  </button>
                  <button
                    type="button"
                    className={modalStyles.typeButton(
                      newTransaction.type === "expense",
                      modalStyles.colorClasses.blue.typeButtonSelected,
                    )}
                    onClick={() =>
                      setNewTransaction((prev) => ({
                        ...prev,
                        type: "expense",
                      }))
                    }>
                    Expense
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
