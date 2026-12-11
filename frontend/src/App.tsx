import { Route, Routes, useNavigate } from "react-router-dom";
import { useState } from "react";
import Layout from "./components/Layout";
import Dashbroard from "./pages/Dashbroard";
import type { User } from "./types/user";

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

  // Clears the login data and sends the user to the login page
  const handleLogout = (): void => {
    clearAuth();
    navigate("/login");
  };

  return (
    <Routes>
      {/* Layout wraps every page inside it (navbar, sidebar, etc.) */}
      <Route element={<Layout user={user} onLogout={handleLogout} />}>
        <Route path="/" element={<Dashbroard />} />
      </Route>
    </Routes>
  );
}

export default App;
