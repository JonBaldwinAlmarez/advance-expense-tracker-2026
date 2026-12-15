import { useEffect, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { sidebarStyles, cn } from "../assets/dummyStyles";
import { AnimatePresence, motion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  User as UserIcon,
  X,
} from "lucide-react";
import type { User } from "../types/user";

/* ---------- Types ---------- */

// Props passed in by Layout
type SidebarProps = {
  user: User | null; // null means "not logged in"
  isSidebarCollapsed: boolean; // true = icons only
  setSidebarCollapsed: Dispatch<SetStateAction<boolean>>; // setter from useState
  onLogout?: () => void; // clears the app's login state
};

// One entry in the side menu
type MenuItem = {
  text: string;
  path: string;
  icon: ReactNode;
};

/* ---------- Constants ---------- */

// Links shown in both the desktop sidebar and the mobile drawer
const MENU_ITEMS: MenuItem[] = [
  { text: "Dashboard", path: "/", icon: <Home size={20} /> },
  { text: "Income", path: "/income", icon: <ArrowUp size={20} /> },
  { text: "Expenses", path: "/expense", icon: <ArrowDown size={20} /> },
  { text: "Profile", path: "/profile", icon: <UserIcon size={20} /> },
];

// External support page (replace with your real support URL)
const SUPPORT_URL = "https://www.google.com/";

export default function Sidebar({
  user,
  isSidebarCollapsed,
  setSidebarCollapsed,
  onLogout,
}: SidebarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Mobile drawer open/closed
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  // Text of the desktop menu item under the mouse (null = none)
  const [activeHover, setActiveHover] = useState<string | null>(null);

  // Fall back to defaults when the name or email is missing or empty
  const username: string = user?.name?.trim() || "User";
  const email: string = user?.email || "user@example.com";
  const initial: string = username.charAt(0).toUpperCase();

  // Lock page scrolling while the mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  // Clear saved login data, tell the app, and go to the login page
  const handleLogout = (): void => {
    setMobileOpen(false);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    onLogout?.();
    navigate("/login");
  };

  // Expand or collapse the desktop sidebar
  const toggleSidebar = (): void => setSidebarCollapsed((c) => !c);

  // A menu item is active on its own path (and nested paths, except "/")
  const isPathActive = (path: string): boolean =>
    path === "/" ? pathname === "/" : pathname.startsWith(path);

  // One desktop menu row
  const renderMenuItem = ({ text, path, icon }: MenuItem): ReactNode => {
    const isActive: boolean = isPathActive(path);

    return (
      <motion.li
        key={text}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}>
        <Link
          to={path}
          className={cn(
            sidebarStyles.menuItem.base,
            isActive
              ? sidebarStyles.menuItem.active
              : sidebarStyles.menuItem.inactive,
            isSidebarCollapsed
              ? sidebarStyles.menuItem.collapsed
              : sidebarStyles.menuItem.expanded,
          )}
          onMouseEnter={() => setActiveHover(text)}
          onMouseLeave={() => setActiveHover(null)}>
          <span
            className={
              isActive
                ? sidebarStyles.menuIcon.active
                : sidebarStyles.menuIcon.inactive
            }>
            {icon}
          </span>

          {/* Label is hidden when the sidebar is collapsed */}
          <AnimatePresence initial={false}>
            {!isSidebarCollapsed && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}>
                {text}
              </motion.span>
            )}
          </AnimatePresence>

          {/* Small dot shown while hovering an inactive item */}
          {activeHover === text && !isActive && !isSidebarCollapsed && (
            <span className={sidebarStyles.activeIndicator}></span>
          )}
        </Link>
      </motion.li>
    );
  };

  return (
    <>
      {/* ---------- Desktop sidebar ---------- */}
      <motion.div
        className={sidebarStyles.sidebarContainer.base}
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1, width: isSidebarCollapsed ? 80 : 256 }}
        transition={{ type: "spring", damping: 25 }}>
        <div className={sidebarStyles.sidebarInner.base}>
          {/* Collapse / expand button */}
          <button
            onClick={toggleSidebar}
            aria-label={
              isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            className={sidebarStyles.toggleButton.base}>
            <motion.div
              initial={{ rotate: 0 }}
              animate={{ rotate: isSidebarCollapsed ? 0 : 180 }}
              transition={{ duration: 0.3 }}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round">
                <polyline
                  points={
                    isSidebarCollapsed ? "9 18 15 12 9 6" : "15 18 9 12 15 6"
                  }></polyline>
              </svg>
            </motion.div>
          </button>

          {/* User avatar, name, and email */}
          <div
            className={cn(
              sidebarStyles.userProfileContainer.base,
              isSidebarCollapsed
                ? sidebarStyles.userProfileContainer.collapsed
                : sidebarStyles.userProfileContainer.expanded,
            )}>
            <div className="flex items-center">
              <div className={sidebarStyles.userInitials.base}>{initial}</div>
              <AnimatePresence initial={false}>
                {!isSidebarCollapsed && (
                  <motion.div
                    className="ml-3 overflow-hidden"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}>
                    <h2 className="text-sm font-bold text-gray-800 truncate">
                      {username}
                    </h2>
                    <p className="text-xs text-gray-500 truncate">{email}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Menu links */}
          <div className="flex-1 overflow-y-auto py-4 custom-scrollbar">
            <ul className={sidebarStyles.menuList.base}>
              {MENU_ITEMS.map(renderMenuItem)}
            </ul>
          </div>

          {/* Support link (external site, so a plain anchor, not <Link>) */}
          <div
            className={cn(
              sidebarStyles.footerContainer.base,
              isSidebarCollapsed
                ? sidebarStyles.footerContainer.collapsed
                : sidebarStyles.footerContainer.expanded,
            )}>
            <a
              className={cn(
                sidebarStyles.footerLink.base,
                isSidebarCollapsed && sidebarStyles.footerLink.collapsed,
              )}
              href={SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer">
              <HelpCircle size={20} className="text-gray-500" />
              {!isSidebarCollapsed && <span>Support</span>}
            </a>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className={cn(
              sidebarStyles.logoutButton.base,
              isSidebarCollapsed && sidebarStyles.logoutButton.collapsed,
            )}>
            <LogOut size={20} className="text-gray-500" />
            {!isSidebarCollapsed && <span>Logout</span>}
          </button>
        </div>
      </motion.div>

      {/* ---------- Mobile menu button (opens and closes the drawer) ---------- */}
      <motion.button
        onClick={() => setMobileOpen((prev) => !prev)}
        aria-label={mobileOpen ? "Close menu" : "Open menu"}
        className={sidebarStyles.mobileMenuButton}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}>
        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
      </motion.button>

      {/* ---------- Mobile drawer ---------- */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className={sidebarStyles.mobileOverlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}>
            {/* Dark backdrop: tapping it closes the drawer */}
            <motion.div
              className={sidebarStyles.mobileBackdrop}
              onClick={() => setMobileOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />

            {/* The drawer panel */}
            <motion.div
              className={sidebarStyles.mobileSidebar.base}
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{
                type: "spring",
                damping: 25,
                stiffness: 200,
              }}>
              <div className="flex flex-col relative h-full">
                {/* Header: user info and close button */}
                <div className={sidebarStyles.mobileHeader}>
                  <div className={sidebarStyles.mobileUserContainer}>
                    <div className={sidebarStyles.userInitials.base}>
                      {initial}
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-gray-700">
                        {username}
                      </h2>
                      <p className="text-sm text-gray-700">{email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close menu">
                    <X size={24} className="text-gray-600" />
                  </button>
                </div>

                {/* Menu links (tapping one closes the drawer) */}
                <div className="flex-1 overflow-auto">
                  <ul className={sidebarStyles.mobileMenuList}>
                    {MENU_ITEMS.map(({ text, path, icon }) => {
                      const isActive: boolean = isPathActive(path);

                      return (
                        <motion.li key={text} whileTap={{ scale: 0.98 }}>
                          <Link
                            to={path}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                              sidebarStyles.mobileMenuItem.base,
                              isActive
                                ? sidebarStyles.mobileMenuItem.active
                                : sidebarStyles.mobileMenuItem.inactive,
                            )}>
                            <span
                              className={
                                isActive
                                  ? sidebarStyles.menuIcon.active
                                  : sidebarStyles.menuIcon.inactive
                              }>
                              {icon}
                            </span>
                            <span>{text}</span>
                          </Link>
                        </motion.li>
                      );
                    })}
                  </ul>
                </div>

                {/* Footer: support and logout */}
                <div className={sidebarStyles.mobileFooter}>
                  <a
                    onClick={() => setMobileOpen(false)}
                    href={SUPPORT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={sidebarStyles.mobileFooterLink}>
                    <HelpCircle size={20} className="text-gray-500" />
                    <span>Support</span>
                  </a>
                  <button
                    onClick={handleLogout}
                    className={sidebarStyles.mobileLogoutButton}>
                    <LogOut size={20} className="text-gray-500" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
