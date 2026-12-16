import { useCallback, useEffect, useState } from "react";
import {
  createTransaction,
  getAllTransactions,
  removeTransaction,
  updateTransaction,
} from "../services/transactionService";
import { logError } from "../utils/logError";
import type {
  EditTransaction,
  NewTransaction,
  Transaction,
  TransactionType,
} from "../types/transaction";

// Owns the transaction list: loads it, and reloads it after every change.
// Components just call this hook and never touch Axios.
export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // useCallback keeps the function identity stable, so effects can depend on it
  const fetchTransactions = useCallback(async (): Promise<void> => {
    // Without a token the API would answer 401, so skip the request
    if (!localStorage.getItem("token")) return;

    try {
      setLoading(true);
      setTransactions(await getAllTransactions());
      setLastUpdated(new Date());
    } catch (err) {
      logError("Failed to fetch transactions", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const addTransaction = useCallback(
    async (transaction: NewTransaction): Promise<boolean> => {
      try {
        await createTransaction(transaction);
        await fetchTransactions();
        return true;
      } catch (err) {
        logError("Failed to add transaction", err);
        throw err; // let the form show its own error message
      }
    },
    [fetchTransactions],
  );

  const editTransaction = useCallback(
    async (id: string, transaction: EditTransaction): Promise<boolean> => {
      try {
        await updateTransaction(id, transaction);
        await fetchTransactions();
        return true;
      } catch (err) {
        logError("Failed to edit transaction", err);
        throw err;
      }
    },
    [fetchTransactions],
  );

  const deleteTransaction = useCallback(
    async (id: string, type: TransactionType): Promise<boolean> => {
      try {
        await removeTransaction(id, type);
        await fetchTransactions();
        return true;
      } catch (err) {
        logError("Failed to delete transaction", err);
        throw err;
      }
    },
    [fetchTransactions],
  );

  // Load the data once when the component using this hook first appears
  useEffect(() => {
    void fetchTransactions();
  }, [fetchTransactions]);

  return {
    transactions,
    loading,
    lastUpdated,
    fetchTransactions,
    addTransaction,
    editTransaction,
    deleteTransaction,
  };
}
