import type { ReactNode } from "react";
import {
  Activity,
  ArrowUp,
  Car,
  CreditCard,
  Gift,
  Home,
  PiggyBank,
  ShoppingCart,
  Utensils,
  Zap,
} from "lucide-react";

// Icon shown next to each category (look one up with CATEGORY_ICONS[category])
export const CATEGORY_ICONS: Record<string, ReactNode> = {
  Food: <Utensils className="w-4 h-4" />,
  Housing: <Home className="w-4 h-4" />,
  Transport: <Car className="w-4 h-4" />,
  Shopping: <ShoppingCart className="w-4 h-4" />,
  Entertainment: <Gift className="w-4 h-4" />,
  Utilities: <Zap className="w-4 h-4" />,
  Healthcare: <Activity className="w-4 h-4" />,
  Salary: <ArrowUp className="w-4 h-4" />,
  Freelance: <CreditCard className="w-4 h-4" />,
  Savings: <PiggyBank className="w-4 h-4" />,
};
