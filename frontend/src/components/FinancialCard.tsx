import type { ReactNode } from "react";

/* ---------- Types ---------- */

type FinancialCardProps = {
  icon: ReactNode; // icon shown before the label (e.g. a Lucide icon)
  label: string; // small title, e.g. "Total Balance"
  additionalContent: ReactNode; // the main value, e.g. "$ 1,200.00"
  borderColor?: string; // Tailwind border classes, e.g. "border-l-4 border-blue-500"
  bgColor?: string; // Tailwind background class
};

// A small summary card: an icon with a label on top and a large value below
export default function FinancialCard({
  icon,
  label,
  additionalContent,
  borderColor = "",
  bgColor = "bg-white",
}: FinancialCardProps) {
  // Use the default gray border only when no custom border color is given.
  // Two border colors on one element conflict, and the winner depends on
  // the order of Tailwind's generated CSS, not on the order of the classes.
  const borderClass: string = borderColor || "border-gray-100";

  return (
    <div
      className={`${bgColor} rounded-xl p-5 lg:-mx-2 lg:p-2 shadow-sm border hover:shadow-md transition-all ${borderClass}`}>
      {/* Icon and label */}
      <div className="text-sm font-medium text-gray-600 flex items-center gap-2">
        {icon}
        {label}
      </div>

      {/* A div, not a <p>: the content can be any element, and a <p> cannot
          contain block elements (React warns about invalid nesting) */}
      <div className="text-2xl font-bold text-gray-800 mt-1">
        {additionalContent}
      </div>
    </div>
  );
}
