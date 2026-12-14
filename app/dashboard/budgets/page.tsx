"use client";

import React, { useState } from "react";
import { useDatabase } from "@/hooks/use-database";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { BudgetForm } from "@/components/forms/budget-form";
import { MonthSwitcher } from "@/components/month-switcher";
import { PageHeader } from "@/components/page-header";
import { BudgetProgress, getBudgetStatus } from "@/components/budget-progress";
import { BudgetPlanner } from "@/components/budget-planner";
import { formatCurrency, formatMonth } from "@/utils/formatters";
import { CATEGORY_PRESETS } from "@/utils/constants";
import { Wallet, Plus, Edit2, Trash2, AlertCircle, Check } from "lucide-react";

export default function BudgetsPage() {
  const {
    profile,
    transactions,
    budgets,
    activeMonth,
    setActiveMonth,
    updateBudget,
  } = useDatabase();
  const currency = profile?.currency || "GHS";

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<{
    category: string;
    limit_amount: number;
  } | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);

  // Get active month's transactions
  const activeMonthTxs = transactions.filter(
    (t) => t.date.substring(0, 7) === activeMonth,
  );

  // Map budgets with spent data
  const budgetList = budgets.map((b) => {
    const spent = activeMonthTxs
      .filter((t) => t.type === "expense" && t.category === b.category)
      .reduce((sum, t) => sum + t.amount, 0);
    const percentage = b.limit_amount > 0 ? (spent / b.limit_amount) * 100 : 0;
    const remaining = Math.max(0, b.limit_amount - spent);

    return {
      ...b,
      spent,
      percentage,
      remaining,
      status: getBudgetStatus(spent, b.limit_amount),
    };
  });

  // Categories already budgeted
  const budgetedCategories = budgets.map((b) => b.category);
  const availableCategories = CATEGORY_PRESETS.filter(
    (cat) => cat.id !== "salary" && !budgetedCategories.includes(cat.label),
  );

  const handleRemoveBudget = async () => {
    if (!deletingCategory) return;
    try {
      await updateBudget(deletingCategory, undefined, activeMonth);
      setDeletingCategory(null);
    } catch {
      // The provider already toasts failures; keep the dialog open so the user can retry.
    }
  };

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Category Budgets"
        description={`Set and monitor expenditure thresholds for ${formatMonth(activeMonth)}.`}
      >
        <MonthSwitcher month={activeMonth} onChange={setActiveMonth} />

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button
              size="lg"
              className="h-9"
              disabled={availableCategories.length === 0}
            >
              <Plus size={14} />
              <span>Create Budget</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md w-[calc(100%-2rem)] sm:w-full">
            <DialogHeader>
              <DialogTitle className="text-base font-semibold">
                Create Category Budget
              </DialogTitle>
              <DialogDescription className="text-xs">
                Set a monthly limit for a spending category.
              </DialogDescription>
            </DialogHeader>
            <BudgetForm
              month={activeMonth}
              onSuccess={() => setIsAddOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </PageHeader>

      <BudgetPlanner
        month={activeMonth}
        currency={currency}
        transactions={transactions}
        budgets={budgets}
        onApply={updateBudget}
      />

      {/* Main Grid View */}
      {budgetList.length === 0 ? (
        <Card className="border-dashed py-12 animate-stagger-2">
          <CardContent className="flex flex-col items-center justify-center text-center space-y-2 pt-0">
            <div className="size-11 grid place-items-center bg-secondary rounded-full text-muted-foreground mb-1">
              <Wallet className="h-6 w-6" />
            </div>
            <h3 className="font-semibold text-sm text-foreground">
              No Budgets Configured
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm font-normal">
              You have not configured any monthly budget targets for{" "}
              {formatMonth(activeMonth)}. Create one above to monitor your
              spending limits.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-stagger-2">
          {budgetList.map((item) => {
            const preset = CATEGORY_PRESETS.find(
              (c) => c.label === item.category,
            );

            return (
              <Card
                key={item.id}
                className="shadow-xs flex flex-col justify-between transition-colors duration-150 hover:border-foreground/15"
              >
                <CardHeader className="pb-3 pt-4 px-4 border-b border-border/60">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: preset?.color || "#94a3b8" }}
                      />
                      <CardTitle className="text-sm font-semibold">
                        {item.category}
                      </CardTitle>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() =>
                          setEditingBudget({
                            category: item.category,
                            limit_amount: item.limit_amount,
                          })
                        }
                        title="Adjust limit"
                        aria-label={`Adjust ${item.category} limit`}
                      >
                        <Edit2 size={13} />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setDeletingCategory(item.category)}
                        title="Delete budget"
                        aria-label={`Delete ${item.category} budget`}
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-4 space-y-3.5 flex-grow flex flex-col justify-between">
                  <div className="flex justify-between items-baseline">
                    <div className="space-y-0.5">
                      <span className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                        {formatCurrency(item.spent, currency)}
                      </span>
                      <span className="text-xs text-muted-foreground ml-1.5 font-normal">
                        spent
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-medium text-muted-foreground tabular-nums">
                        Limit: {formatCurrency(item.limit_amount, currency)}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1.5">
                    <BudgetProgress
                      percentage={item.percentage}
                      status={item.status}
                      label={`${item.category} budget utilization`}
                    />

                    <div className="flex justify-between text-xs font-normal text-muted-foreground">
                      <span>{item.percentage.toFixed(0)}% utilized</span>
                      {item.status === "exceeded" ? (
                        <span className="text-destructive flex items-center gap-1 font-medium">
                          <AlertCircle size={11} /> Exceeded by{" "}
                          {formatCurrency(
                            item.spent - item.limit_amount,
                            currency,
                          )}
                        </span>
                      ) : item.status === "warning" ? (
                        <span className="text-warning flex items-center gap-1 font-medium">
                          <AlertCircle size={11} />{" "}
                          {formatCurrency(item.remaining, currency)} remaining
                        </span>
                      ) : (
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Check size={11} className="text-success" />{" "}
                          {formatCurrency(item.remaining, currency)} remaining
                        </span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Adjust Limit Dialog Modal */}
      <Dialog
        open={!!editingBudget}
        onOpenChange={(open) => !open && setEditingBudget(null)}
      >
        <DialogContent className="max-w-md w-[calc(100%-2rem)] sm:w-full">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              Adjust Budget Limit
            </DialogTitle>
            <DialogDescription className="text-xs">
              Modify the monthly limit for this category.
            </DialogDescription>
          </DialogHeader>
          {editingBudget && (
            <BudgetForm
              category={editingBudget.category}
              limitAmount={editingBudget.limit_amount}
              month={activeMonth}
              onSuccess={() => setEditingBudget(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!deletingCategory}
        onOpenChange={(open) => !open && setDeletingCategory(null)}
      >
        <DialogContent className="max-w-sm w-[calc(100%-2rem)] sm:w-full">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              Delete Budget
            </DialogTitle>
            <DialogDescription className="text-xs">
              Remove the {deletingCategory} budget for{" "}
              {formatMonth(activeMonth)}? Logged transactions are not affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeletingCategory(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleRemoveBudget}
            >
              Delete Budget
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
