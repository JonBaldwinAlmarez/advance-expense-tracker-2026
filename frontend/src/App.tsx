import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import axios from "axios";

import Layout from "./components/Layout";
import Dashbroard from "./pages/Dashbroard";
import Login from "./components/Login";
import Signup from "./components/Signup";
import { BASE_URL } from "./config/api";
import type { User } from "./types/user";
import Income from "./pages/Income";

/* ---------- Types ---------- */

// Response from GET /user/me
type MeResponse = {
  success: boolean;
  user?: User;
};

// Everything we can restore from browser storage
type StoredAuth = {
  user: User | null;
  token: string | null;
  remember: boolean; // true when it was saved in localStorage
};

/* ---------- Storage helpers ----------
   Plain functions outside the component: no React state, so effects can use
   them without dependency warnings. */

// Removes the saved login from both storages
const clearStoredAuth = (): void => {
  try {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("token");
  } catch (error) {
    console.error("clearStoredAuth error:", error);
  }
};

// Saves the login: localStorage when "Remember me" is ticked (survives closing
// the browser), otherwise sessionStorage (cleared when the tab closes)
const saveAuth = (user: User, token: string, remember: boolean): void => {
  const storage = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;

  try {
    // Remove any older login from the other storage so they can't conflict
    other.removeItem("user");
    other.removeItem("token");

    storage.setItem("user", JSON.stringify(user));
    storage.setItem("token", token);
  } catch (error) {
    console.error("saveAuth error:", error);
  }
};

// Reads the saved login. The token and user are always read from the SAME
// storage, so they can never come from two different logins.
const readStoredAuth = (): StoredAuth => {
  const remember = localStorage.getItem("token") !== null;
  const storage = remember ? localStorage : sessionStorage;

  const token = storage.getItem("token");
  const rawUser = storage.getItem("user");

  let user: User | null = null;
  if (rawUser) {
    try {
      user = JSON.parse(rawUser) as User;
    } catch {
      user = null; // corrupted data: treat as "no saved user"
    }
  }

  return { user, token, remember };
};

/* ---------- Small components ---------- */

type ProtectedRouteProps = {
  children: ReactNode;
  token: string | null;
};

// Sends visitors without a login to the login page.
// App shows a spinner until the saved login is restored, so by the time this
// renders, `token` is already accurate.
const ProtectedRoute = ({ children, token }: ProtectedRouteProps) =>
  token ? <>{children}</> : <Navigate to="/login" replace />;

// Scrolls the page to the top whenever the route changes
const ScrollToTop = () => {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, [location.pathname]);

  return null;
};

function App() {
  // null means "not logged in"
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  // true while we restore the saved login on first load
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const navigate = useNavigate();

  // Restore the saved login once when the app first loads
  useEffect(() => {
    const initializeAuth = async (): Promise<void> => {
      try {
        const {
          user: savedUser,
          token: savedToken,
          remember,
        } = readStoredAuth();

        // Nothing saved: the visitor is logged out
        if (!savedToken) return;

        // Saved user and token: restore them without asking the server
        if (savedUser) {
          setUser(savedUser);
          setToken(savedToken);
          return;
        }

        // Only a token was saved: load the profile with it
        try {
          const res = await axios.get<MeResponse>(`${BASE_URL}/user/me`, {
            headers: { Authorization: `Bearer ${savedToken}` },
          });

          if (res.data.user) {
            saveAuth(res.data.user, savedToken, remember);
            setUser(res.data.user);
            setToken(savedToken);
          } else {
            clearStoredAuth();
          }
        } catch (error) {
          console.warn("Could not fetch profile with stored token:", error);
          clearStoredAuth(); // the token is invalid or expired
        }
      } catch (error) {
        console.error("Error restoring login:", error);
        clearStoredAuth();
      } finally {
        setIsLoading(false);
      }
    };

    void initializeAuth();
  }, []);

  // Called by Login and Signup after success. App is the ONLY place that
  // saves the login, so Login and Signup don't need their own persistAuth.
  const handleAuthSuccess = (
    userData: User,
    remember: boolean,
    tokenFromApi: string,
  ): void => {
    saveAuth(userData, tokenFromApi, remember);
    setUser(userData);
    setToken(tokenFromApi);
  };

  // Clears the login and goes to the login page
  const handleLogout = (): void => {
    clearStoredAuth();
    setUser(null);
    setToken(null);
    navigate("/login");
  };

  // Loading screen while the saved login is being restored
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <ScrollToTop />

      <Routes>
        {/* Public pages (no navbar or sidebar) */}
        <Route path="/login" element={<Login onLogin={handleAuthSuccess} />} />
        <Route
          path="/signup"
          element={<Signup onSignup={handleAuthSuccess} />}
        />

        {/* Protected pages share the Layout (navbar, sidebar, outlet).
            Transactions come from Layout's useTransactions hook through the
            Outlet context, so no transaction props are passed here. */}
        <Route
          element={
            <ProtectedRoute token={token}>
              <Layout user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }>
          <Route path="/" element={<Dashbroard />} />
          <Route path="income" element={<Income />} />
        </Route>

        {/* Any unknown address goes to the dashboard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
