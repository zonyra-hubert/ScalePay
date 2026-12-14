"use client";

import { useMemo, useState, type FormEvent } from "react";
import { BrainCircuit, Loader2, PiggyBank, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";
import { Budget, Transaction } from "@/types";
import { CATEGORY_PRESETS } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatters";

interface Allocation {
  category: string;
  amount: number;
  reason: string;
}

interface BudgetPlannerProps {
  month: string;
  currency: string;
  transactions: Transaction[];
  budgets: Budget[];
  onApply: (
    category: string,
    limit: number | undefined,
    month: string,
  ) => Promise<void>;
}

function getRecentMonthKeys(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return Array.from({ length: 3 }, (_, index) => {
    const date = new Date(year, monthNumber - 1 - index, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  });
}

export function BudgetPlanner({
  month,
  currency,
  transactions,
  budgets,
  onApply,
}: BudgetPlannerProps) {
  const [total, setTotal] = useState("");
  const [priorities, setPriorities] = useState("");
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [summary, setSummary] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const recentData = useMemo(() => {
    const recentMonths = getRecentMonthKeys(month);
    const relevantTransactions = transactions.filter((transaction) =>
      recentMonths.includes(transaction.date.slice(0, 7)),
    );
    const categoryExpenses: Record<string, number> = {};
    for (const transaction of relevantTransactions) {
      if (transaction.type !== "expense") continue;
      categoryExpenses[transaction.category] =
        (categoryExpenses[transaction.category] || 0) +
        Number(transaction.amount) / 3;
    }

    const averageIncome = relevantTransactions
      .filter((transaction) => transaction.type === "income")
      .reduce((sum, transaction) => sum + Number(transaction.amount) / 3, 0);

    return { averageIncome, categoryExpenses };
  }, [month, transactions]);

  const handleGenerate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsGenerating(true);
    setAllocations([]);
    setSummary("");

    try {
      let accessToken: string | undefined;
      if (supabase) {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        accessToken = session?.access_token;
      }

      const response = await fetch("/api/budget-plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          totalBudget: Number(total),
          currency,
          priorities,
          averageIncome: recentData.averageIncome,
          categoryExpenses: recentData.categoryExpenses,
          currentBudgets: budgets.map(({ category, limit_amount }) => ({
            category,
            amount: limit_amount,
          })),
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Could not generate a budget plan.");
      }

      setAllocations(result.allocations);
      setSummary(result.summary);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not generate a budget plan.",
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = async () => {
    setError(null);
    setIsApplying(true);
    try {
      for (const allocation of allocations) {
        await onApply(
          allocation.category,
          allocation.amount > 0 ? allocation.amount : undefined,
          month,
        );
      }
      setAllocations([]);
      setSummary("");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Some budget limits could not be saved.",
      );
    } finally {
      setIsApplying(false);
    }
  };

  const allocatedTotal = allocations.reduce(
    (sum, allocation) => sum + allocation.amount,
    0,
  );

  return (
    <Card className="shadow-xs">
      <CardHeader className="border-b border-border/60 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <BrainCircuit className="size-4 text-foreground" />
          <CardTitle className="text-sm font-semibold">
            Plan this month with AI
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <form
          onSubmit={handleGenerate}
          className="grid gap-3 md:grid-cols-[minmax(150px,0.8fr)_minmax(220px,1.4fr)_auto] md:items-end"
        >
          <div className="space-y-1.5">
            <Label htmlFor="monthly-budget-total">
              Total monthly amount ({currency})
            </Label>
            <Input
              id="monthly-budget-total"
              type="number"
              min="0.01"
              step="0.01"
              max="1000000000"
              required
              value={total}
              onChange={(event) => setTotal(event.target.value)}
              placeholder="e.g. 5000"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="budget-priorities">Priorities (optional)</Label>
            <Input
              id="budget-priorities"
              maxLength={500}
              value={priorities}
              onChange={(event) => setPriorities(event.target.value)}
              placeholder="Rent, school fees, save for emergencies..."
            />
          </div>
          <Button
            type="submit"
            disabled={isGenerating || !total}
            className="gap-2"
          >
            {isGenerating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <WandSparkles className="size-4" />
            )}
            {isGenerating ? "Planning..." : "Generate plan"}
          </Button>
        </form>

        <p className="text-xs text-muted-foreground">
          AI uses your recent income and spending to suggest limits for
          essentials, food, transport, and savings. Review the split before
          applying it.
        </p>

        {error && (
          <p
            role="alert"
            className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {error}
          </p>
        )}

        {allocations.length > 0 && (
          <div className="space-y-3 border-t border-border/60 pt-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">
                  Suggested monthly split
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">{summary}</p>
              </div>
              <p className="whitespace-nowrap text-sm font-semibold tabular-nums">
                {formatCurrency(allocatedTotal, currency)} total
              </p>
            </div>

            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {allocations.map((allocation) => {
                const category = CATEGORY_PRESETS.find(
                  (preset) => preset.label === allocation.category,
                );
                const isSavings = allocation.category === "Savings";
                return (
                  <li
                    key={allocation.category}
                    className="flex min-w-0 items-start gap-2.5 rounded-md border border-border/70 p-3"
                  >
                    {isSavings ? (
                      <PiggyBank className="mt-0.5 size-4 shrink-0 text-success" />
                    ) : (
                      <span
                        className="mt-1 size-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: category?.color || "#94a3b8",
                        }}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-xs font-medium">
                          {allocation.category}
                        </span>
                        <span className="shrink-0 text-xs font-semibold tabular-nums">
                          {formatCurrency(allocation.amount, currency)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {allocation.reason}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex justify-end">
              <Button
                onClick={handleApply}
                disabled={isApplying}
                size="sm"
                className="gap-2"
              >
                {isApplying && <Loader2 className="size-3.5 animate-spin" />}
                Apply monthly budgets
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
