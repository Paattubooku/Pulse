"use client";

import clsx from "clsx";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  variant?: "water" | "expense" | "accent" | "success" | "warning";
  className?: string;
}

const variantStyles = {
  water: {
    glow: "glow-water",
    iconBg: "bg-water/10",
    iconColor: "text-water",
    valueBg: "from-water to-water-dark bg-clip-text text-transparent bg-gradient-to-br",
  },
  expense: {
    glow: "glow-expense",
    iconBg: "bg-expense/10",
    iconColor: "text-expense",
    valueBg: "from-expense to-expense-dark bg-clip-text text-transparent bg-gradient-to-br",
  },
  accent: {
    glow: "glow-accent",
    iconBg: "bg-accent/10",
    iconColor: "text-accent-light",
    valueBg: "from-accent-light to-accent bg-clip-text text-transparent bg-gradient-to-br",
  },
  success: {
    glow: "",
    iconBg: "bg-success/10",
    iconColor: "text-success",
    valueBg: "text-success",
  },
  warning: {
    glow: "",
    iconBg: "bg-warning/10",
    iconColor: "text-warning",
    valueBg: "text-warning",
  },
};

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = "accent",
  className,
}: StatCardProps) {
  const s = variantStyles[variant];
  return (
    <div
      className={clsx(
        "relative overflow-hidden rounded-2xl bg-bg-card border border-border p-5 transition-all duration-300 hover:border-border-focus/30",
        s.glow,
        className
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div
          className={clsx(
            "w-10 h-10 rounded-xl flex items-center justify-center",
            s.iconBg
          )}
        >
          <Icon size={20} className={s.iconColor} />
        </div>
      </div>
      <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-1">
        {title}
      </p>
      <p className={clsx("text-2xl font-bold tracking-tight", s.valueBg)}>
        {value}
      </p>
      {subtitle && (
        <p className="text-xs text-text-secondary mt-1">{subtitle}</p>
      )}
    </div>
  );
}
