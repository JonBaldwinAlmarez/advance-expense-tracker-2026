import axios from "axios";
import { BASE_URL } from "../config/api";
import {
  normalizeTransaction,
  safeArrayFromResponse,
} from "../utils/transactions";
import type {
  ApiBody,
  EditTransaction,
  NewTransaction,
  Transaction,
  TransactionType,
} from "../types/transaction";

// The only file that knows about URLs and Axios. If the API changes,
// this is the only file you edit. It throws on failure; callers decide
// what to do with the error.

// Authorization header built from the saved token
const getAuthHeaders = (): Record<string, string> => {
  const token =
    localStorage.getItem("token") ?? sessionStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Loads income and expenses, merges them, and sorts newest first
export async function getAllTransactions(): Promise<Transaction[]> {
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

  return [...incomes, ...expenses].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

// POST /income/add or /expense/add
export async function createTransaction(
  transaction: NewTransaction,
): Promise<void> {
  const endpoint = transaction.type === "income" ? "income/add" : "expense/add";
  await axios.post(`${BASE_URL}/${endpoint}`, transaction, {
    headers: getAuthHeaders(),
  });
}

// PUT /income/update/:id or /expense/update/:id
export async function updateTransaction(
  id: string,
  transaction: EditTransaction,
): Promise<void> {
  const endpoint =
    transaction.type === "income" ? "income/update" : "expense/update";
  await axios.put(`${BASE_URL}/${endpoint}/${id}`, transaction, {
    headers: getAuthHeaders(),
  });
}

// DELETE /income/delete/:id or /expense/delete/:id
export async function removeTransaction(
  id: string,
  type: TransactionType,
): Promise<void> {
  const endpoint = type === "income" ? "income/delete" : "expense/delete";
  await axios.delete(`${BASE_URL}/${endpoint}/${id}`, {
    headers: getAuthHeaders(),
  });
}
