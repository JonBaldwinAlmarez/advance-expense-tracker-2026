import { Route, Routes, useNavigate } from "react-router-dom";
import { useState } from "react";
import Layout from "./components/Layout";
import Dashbroard from "./pages/Dashbroard";
import type { User } from "./types/user";
import Login from "./components/Login";

function App() {
  // null means "not logged in"
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  // useNavigate must be CALLED to get the navigate function
  const navigate = useNavigate();

  // Removes saved login data from both storages and resets the state
  const clearAuth = (): void => {
    try {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      sessionStorage.removeItem("user");
      sessionStorage.removeItem("token");
    } catch (error) {
      console.error("clearAuth Error:", error);
    }
    setUser(null);
    setToken(null);
  };

  const persistAuth = (userObj, tokenStr, remember = false) => {
    try {
      if (remember) {
        if (userObj) localStorage.setItem("user", JSON.stringify(userObj));
        if (tokenStr) localStorage.setItem("token", tokenStr);
        sessionStorage.removeItem("user");
        sessionStorage.removeItem("token");
      } else {
        if (userObj) sessionStorage.setItem("user", JSON.stringify(userObj));
        if (tokenStr) sessionStorage.setItem("token", tokenStr);
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
      setUser(userObj || null);
      setToken(tokenStr || null);
    } catch (err) {
      console.error("persistAuth error:", err);
    }
  };

  // Clears the login data and sends the user to the login page
  const handleLogout = (): void => {
    clearAuth();
    navigate("/login");
  };

  const handleLogin = (userData, remember = false, tokenFromApi = null) => {
    persistAuth(userData, remember, tokenFromApi);
  };

  return (
    <Routes>
      {/* Layout wraps every page inside it (navbar, sidebar, etc.) */}
      <Route path="/login" element={<Login onLogin={handleLogin} />} />
      <Route element={<Layout user={user} onLogout={handleLogout} />}>
        <Route path="/" element={<Dashbroard />} />
      </Route>
    </Routes>
  );
}

export default App;
