import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import Layout from "./components/Layout";
import Dashbroard from "./pages/Dashbroard";
import type { User } from "./types/user";
import Login from "./components/Login";
import Signup from "./components/Signup";
import axios from "axios";

// API base URL from your Vite environment variables.
const API_URL = import.meta.env.VITE_API_URL;

// Defines the structure of a transaction.
type Transaction = {
  id: string;
  [key: string]: unknown;
};

// Loads saved transactions from localStorage.
const getTransactionsFromStorage = (): Transaction[] => {
  try {
    const saved = localStorage.getItem("transactions");

    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.error("Error loading transactions:", error);
    return [];
  }
};

// Protects routes that require authentication.
type ProtectedRouteProps = {
  children: ReactNode;
  token: string | null;
  isLoading: boolean;
};

const ProtectedRoute = ({
  children,
  token,
  isLoading,
}: ProtectedRouteProps) => {
  const localToken = localStorage.getItem("token");
  const sessionToken = sessionStorage.getItem("token");

  const hasToken = token || localToken || sessionToken;

  // Wait until authentication initialization is complete.
  if (isLoading) {
    return null;
  }

  // Redirect unauthenticated users to the login page.
  if (!hasToken) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Scrolls the page to the top whenever the route changes.
const ScrollToTop = () => {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, [location.pathname]);

  return null;
};

function App() {
  // Stores the currently logged-in user.
  // null means the user is not logged in.
  const [user, setUser] = useState<User | null>(null);

  // Stores the authentication token returned by the API.
  const [token, setToken] = useState<string | null>(null);

  // Gets the navigate function for redirecting between pages.
  const navigate = useNavigate();

  // Stores application transactions.
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  // Tracks whether authentication data is still being initialized.
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Removes authentication data from both storages and resets the state.
  const clearAuth = (): void => {
    try {
      localStorage.removeItem("user");
      localStorage.removeItem("token");

      sessionStorage.removeItem("user");
      sessionStorage.removeItem("token");
    } catch (error) {
      console.error("clearAuth Error:", error);
    }

    // Reset authentication state.
    setUser(null);
    setToken(null);
  };

  // Saves user information and token depending on the Remember Me option.
  const persistAuth = (
    userObj: User | null,
    tokenStr: string | null,
    remember: boolean = false,
  ): void => {
    try {
      if (remember) {
        // Save login information even after closing the browser.
        if (userObj) {
          localStorage.setItem("user", JSON.stringify(userObj));
        }

        if (tokenStr) {
          localStorage.setItem("token", tokenStr);
        }

        // Remove previous session-based login information.
        sessionStorage.removeItem("user");
        sessionStorage.removeItem("token");
      } else {
        // Save login information only for the current browser session.
        if (userObj) {
          sessionStorage.setItem("user", JSON.stringify(userObj));
        }

        if (tokenStr) {
          sessionStorage.setItem("token", tokenStr);
        }

        // Remove previous persistent login information.
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }

      // Update the application's authentication state.
      setUser(userObj);
      setToken(tokenStr);
    } catch (error) {
      console.error("persistAuth Error:", error);
    }
  };

  // Clears authentication data and redirects the user to the login page.
  const handleLogout = (): void => {
    clearAuth();
    navigate("/login");
  };

  // Handles successful account registration.
  const handleSignup = (
    userData: User,
    remember: boolean = false,
    tokenFromApi: string | null = null,
  ): void => {
    persistAuth(userData, tokenFromApi, remember);
    navigate("/");
  };

  // Handles successful login.
  const handleLogin = (
    userData: User,
    remember: boolean = false,
    tokenFromApi: string | null = null,
  ): void => {
    persistAuth(userData, tokenFromApi, remember);
    navigate("/");
  };

  // Updates user information after profile changes.
  const updateUserData = (updatedUser: User): void => {
    setUser(updatedUser);

    const localToken = localStorage.getItem("token");
    const sessionToken = sessionStorage.getItem("token");

    // Update the user information in the correct storage.
    if (localToken) {
      localStorage.setItem("user", JSON.stringify(updatedUser));
    } else if (sessionToken) {
      sessionStorage.setItem("user", JSON.stringify(updatedUser));
    }
  };

  // transaction helpers

  // Adds a new transaction at the beginning of the transaction list.
  const addTransaction = (newTransaction: Transaction): void => {
    setTransactions((p) => [newTransaction, ...p]);
  };

  // Updates an existing transaction using its ID.
  const editTransaction = (
    id: string,
    updatedTransaction: Transaction,
  ): void => {
    setTransactions((p) =>
      p.map((t) => (t.id === id ? { ...updatedTransaction, id } : t)),
    );
  };

  // Deletes a transaction using its ID.
  const deleteTransaction = (id: string): void => {
    setTransactions((p) => p.filter((t) => t.id !== id));
  };

  // Reloads transactions directly from localStorage.
  const refreshTransactions = (): void => {
    setTransactions(getTransactionsFromStorage());
  };

  // Ty ro load user toklen when mounted
  useEffect(() => {
    const initializeAuth = async (): Promise<void> => {
      try {
        // Retrieve saved authentication data from browser storage.
        const localUserRaw = localStorage.getItem("user");
        const localToken = localStorage.getItem("token");

        const sessionUserRaw = sessionStorage.getItem("user");
        const sessionToken = sessionStorage.getItem("token");

        // Check which storage contains the authentication data.
        const storedUserRaw = localUserRaw || sessionUserRaw;
        const storedToken = localToken || sessionToken || null;

        const tokenFromLocal = !!localToken;

        // Restore the saved user information if available.
        if (storedUserRaw) {
          const storedUser: User = JSON.parse(storedUserRaw);

          setUser(storedUser);
          setToken(storedToken);

          return;
        }

        // Fetch the user profile if only the token is available.
        if (storedToken) {
          try {
            const res = await axios.get<User>(`${API_URL}/api/user/me`, {
              headers: {
                Authorization: `Bearer ${storedToken}`,
              },
            });

            const profile = res.data;

            // Save the retrieved profile and restore authentication.
            persistAuth(profile, storedToken, tokenFromLocal);
          } catch (error) {
            console.warn("Could not fetch profile with stored token: ", error);

            // Remove invalid authentication data.
            clearAuth();
          }
        }
      } catch (error) {
        console.error("error boostrapping auth ", error);
        clearAuth();
      } finally {
        setIsLoading(false);

        try {
          // Restore saved transactions.
          setTransactions(getTransactionsFromStorage());
        } catch (textError) {
          console.error("Error loading transaction: ", textError);
        }
      }
    };

    // Execute the authentication initialization function.
    initializeAuth();
  }, []);

  // Ty ro load user toklen when mounted
  useEffect(() => {
    try {
      // Save transactions whenever the state changes.
      localStorage.setItem("transactions", JSON.stringify(transactions));
    } catch (error) {
      console.error("Error saving transaction", error);
    }
  }, [transactions]);

  // Display a loading screen while authentication is initializing.
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          {/* Loading spinner */}
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>

          {/* Loading message */}
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Automatically scroll to the top when navigating between pages. */}
      <ScrollToTop />

      <Routes>
        {/* Login and signup pages are accessible without the main layout. */}
        <Route path="/login" element={<Login onLogin={handleLogin} />} />
        <Route path="/signup" element={<Signup onSignup={handleSignup} />} />

        {/* Layout wraps protected/main application pages. */}
        <Route
          element={
            <ProtectedRoute token={token} isLoading={isLoading}>
              <Layout user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }>
          <Route
            path="/"
            element={
              <Dashbroard
                transactions={transactions}
                addTransaction={addTransaction}
                editTransaction={editTransaction}
                deleteTransaction={deleteTransaction}
                refreshTransactions={refreshTransactions}
              />
            }
          />
        </Route>
      </Routes>
    </>
  );
}

export default App;
