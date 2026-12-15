import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import { styles } from "../assets/dummyStyles";
import type { User } from "../types/user";
import { useState } from "react";

/* ---------- Types ---------- */
// Props passed in by App
type LayoutProps = {
  user: User | null; // null means "not logged in"
  onLogout: () => void;
};

export default function Layout({ onLogout, user }: LayoutProps) {
  // true when the sidebar is shrunk to icons only
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  return (
    <div className={styles.layout.root}>
      {/* Top bar: logo, user menu, logout */}
      <Navbar user={user} onLogout={onLogout} />

      {/* Side menu */}
      <Sidebar
        user={user}
        isSidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
        onLogout={onLogout}
      />

      <div className={styles.layout.mainContainer(sidebarCollapsed)}>
        <div className={styles.header.container}>
          <div>
            <h1 className={styles.header.title}>Dashboard</h1>
            <p className={styles.header.subtitle}>Welcome Back!</p>
          </div>
        </div>
      </div>

      {/* The current page (Dashboard, etc.) is rendered here */}
      <main className={styles.layout.mainContainer(sidebarCollapsed)}>
        <Outlet />
      </main>
    </div>
  );
}
