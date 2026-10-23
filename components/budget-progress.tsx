import React from "react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const BUDGET_WARNING_THRESHOLD = 85;

export type BudgetStatus = "ok" | "warning" | "exceeded";

export function getBudgetStatus(spent: number, limit: number): BudgetStatus {
  if (spent > limit) return "exceeded";
  const percentage = limit > 0 ? (spent / limit) * 100 : 0;
  return percentage >= BUDGET_WARNING_THRESHOLD ? "warning" : "ok";
}

export const BUDGET_STATUS_TEXT: Record<BudgetStatus, string> = {
  ok: "text-foreground",
  warning: "text-warning",
  exceeded: "text-destructive",
};

const INDICATOR: Record<BudgetStatus, string> = {
  ok: "bg-foreground",
  warning: "bg-warning",
  exceeded: "bg-destructive",
};

interface BudgetProgressProps {
  percentage: number;
  status: BudgetStatus;
  label: string;
  className?: string;
}

export function BudgetProgress({ percentage, status, label, className }: BudgetProgressProps) {
  return (
    <Progress
      value={percentage}
      aria-label={label}
      className={cn("h-1.5", className)}
      indicatorClassName={cn("rounded-full", INDICATOR[status])}
    />
  );
}
