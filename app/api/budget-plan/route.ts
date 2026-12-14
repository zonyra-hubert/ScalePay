import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const categoryNames = [
  "Food & Dining",
  "Rent & Utilities",
  "Transport",
  "Shopping",
  "Entertainment",
  "Investments",
  "Savings",
  "Other",
] as const;

const planRequestSchema = z.object({
  totalBudget: z.coerce.number().positive().max(1_000_000_000),
  currency: z.string().min(2).max(10),
  priorities: z.string().max(500).default(""),
  averageIncome: z.coerce.number().min(0).max(1_000_000_000),
  categoryExpenses: z.record(
    z.string().max(100),
    z.coerce.number().min(0).max(1_000_000_000),
  ),
  currentBudgets: z
    .array(
      z.object({
        category: z.enum(categoryNames),
        amount: z.coerce.number().min(0).max(1_000_000_000),
      }),
    )
    .max(categoryNames.length),
});

const planResponseSchema = z.object({
  summary: z.string().max(300),
  allocations: z
    .array(
      z.object({
        category: z.enum(categoryNames),
        amount: z.number().min(0),
        reason: z.string().max(180),
      }),
    )
    .length(categoryNames.length),
});

export async function POST(request: Request) {
  try {
    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseAnonKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseAnonKey) {
      const token = request.headers
        .get("Authorization")
        ?.replace(/^Bearer\s+/i, "");
      if (!token) {
        return Response.json(
          { error: "Sign in to generate a personalized budget plan." },
          { status: 401 },
        );
      }

      const authClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false },
      });
      const {
        data: { user },
        error,
      } = await authClient.auth.getUser(token);
      if (error || !user) {
        return Response.json(
          { error: "Your session has expired. Sign in and try again." },
          { status: 401 },
        );
      }
    }

    const parsed = planRequestSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json(
        {
          error:
            "The budget details were invalid. Check the amount and try again.",
        },
        { status: 400 },
      );
    }

    const {
      totalBudget,
      currency,
      priorities,
      averageIncome,
      categoryExpenses,
      currentBudgets,
    } = parsed.data;
    const currentBudgetsByCategory = Object.fromEntries(
      currentBudgets.map(({ category, amount }) => [category, amount]),
    );

    const { object } = await generateObject({
      model: google("gemini-2.5-flash"),
      schema: planResponseSchema,
      temperature: 0.2,
      prompt: `Create a practical monthly allocation for a personal budget.
Allocate exactly ${totalBudget} ${currency} across all listed categories. Return one entry per category, with no duplicates, and use amounts that add to the total.
Consider essentials first, especially rent and food. Use recent average income (${averageIncome} ${currency}), recent average spending by category (${JSON.stringify(categoryExpenses)}), existing limits (${JSON.stringify(currentBudgetsByCategory)}), and the user's priorities (${priorities || "none provided"}). Keep a meaningful amount for Savings when feasible; distinguish Savings from Investments. If income is lower than the budget amount, note the risk in the summary and keep the plan conservative.
Categories: ${categoryNames.join(", ")}.
Give a short, concrete reason for each amount. This is general budgeting guidance, not financial advice.`,
    });

    const seen = new Set(object.allocations.map(({ category }) => category));
    if (
      seen.size !== categoryNames.length ||
      categoryNames.some((category) => !seen.has(category))
    ) {
      return Response.json(
        {
          error:
            "The AI returned an incomplete category split. Please generate the plan again.",
        },
        { status: 502 },
      );
    }

    const totalCents = Math.round(totalBudget * 100);
    const rawAmounts = object.allocations.map((allocation) =>
      Math.max(0, allocation.amount),
    );
    const rawTotal = rawAmounts.reduce((sum, amount) => sum + amount, 0);
    if (rawTotal <= 0) {
      return Response.json(
        {
          error:
            "The AI could not create a valid allocation. Please try again.",
        },
        { status: 502 },
      );
    }

    let remainingCents = totalCents;
    const allocations = object.allocations.map((allocation, index) => {
      const amountCents =
        index === object.allocations.length - 1
          ? remainingCents
          : Math.floor((rawAmounts[index] / rawTotal) * totalCents);
      remainingCents -= amountCents;
      return { ...allocation, amount: amountCents / 100 };
    });

    return Response.json({ summary: object.summary, allocations });
  } catch (error) {
    console.error(
      "Budget planning API error:",
      error instanceof Error ? error.message : error,
    );
    return Response.json(
      {
        error: "Unable to generate a budget plan right now. Please try again.",
      },
      { status: 500 },
    );
  }
}
