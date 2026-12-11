import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import { styles } from "../assets/dummyStyles";
import type { User } from "../types/user";

/* ---------- Types ---------- */
// Props passed in by App
type LayoutProps = {
  user: User | null; // null means "not logged in"
  onLogout: () => void;
};

export default function Layout({ onLogout, user }: LayoutProps) {
  return (
    <div className={styles.layout.root}>
      {/* Top bar: logo, user menu, logout */}
      <Navbar user={user} onLogout={onLogout} />

      {/* Side menu */}
      <Sidebar />

      {/* The current page (Dashboard, etc.) is rendered here */}
      <main>
        <Outlet />
      </main>
    </div>
  );
}
