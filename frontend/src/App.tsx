import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useState } from "react";
import Layout from "./components/Layout";
import Dashbroard from "./pages/Dashbroard";
import type { User } from "./types/user";
import Login from "./components/Login";
import Signup from "./components/Signup";

const getTransactionsFromStorage = () => {
  const saved = localStorage.getItem("transactions");
  return saved ? JSON.parse(saved) : [];
};

const protectedRoute = ({ user, children }) => {
  const localToken = localStorage.getItem("token");
  const sessionToken = sessionStorage.getItem("token");
  const hasToken = localToken || sessionToken;

  if (!hasToken) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

function App() {
  // Stores the currently logged-in user.
  // null means the user is not logged in.
  const [user, setUser] = useState<User | null>(null);

  // Stores the authentication token returned by the API.
  const [token, setToken] = useState<string | null>(null);

  // Gets the navigate function for redirecting between pages.
  const navigate = useNavigate();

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

  return (
    <Routes>
      {/* Login and signup pages are accessible without the main layout. */}
      <Route path="/login" element={<Login onLogin={handleLogin} />} />
      <Route path="/signup" element={<Signup onSignup={handleSignup} />} />

      {/* Layout wraps protected/main application pages. */}
      <Route element={<Layout user={user} onLogout={handleLogout} />}>
        <Route path="/" element={<Dashbroard />} />
      </Route>
    </Routes>
  );
}

export default App;
