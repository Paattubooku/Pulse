/**
 * GET /api/v1/expenses/summary  — expense summary for a period
 *
 * Query params:
 *   period = today | week | month | year | custom
 *   start  = ISO date (for custom)
 *   end    = ISO date (for custom)
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { expenses, expenseCategories } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, serverError } from "@/lib/api-response";
import { startOfDay, endOfDay, startOfWeek, startOfMonth } from "@/lib/dates";
import { and, gte, lte, sum, count, avg, eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async (request: NextRequest) => {
  try {
    const url = new URL(request.url);
    const period = url.searchParams.get("period") || "month";
    const now = new Date();

    let start: Date;
    let end: Date;

    switch (period) {
      case "today":
        start = startOfDay(now);
        end = endOfDay(now);
        break;
      case "week":
        start = startOfWeek(now);
        end = endOfDay(now);
        break;
      case "month":
        start = startOfMonth(now);
        end = endOfDay(now);
        break;
      case "year": {
        start = new Date(now.getFullYear(), 0, 1);
        end = endOfDay(now);
        break;
      }
      case "custom": {
        const s = url.searchParams.get("start") || url.searchParams.get("from");
        const e = url.searchParams.get("end") || url.searchParams.get("to");
        start = s ? new Date(s) : startOfMonth(now);
        end = e ? new Date(e) : endOfDay(now);
        break;
      }
      default:
        start = startOfMonth(now);
        end = endOfDay(now);
    }

    const where = and(gte(expenses.spentAt, start), lte(expenses.spentAt, end));

    // Total stats
    const [stats] = await db
      .select({
        totalAmount: sum(expenses.amount),
        totalEntries: count(),
        avgAmount: avg(expenses.amount),
      })
      .from(expenses)
      .where(where);

    // By category
    const byCategory = await db
      .select({
        categoryId: expenses.categoryId,
        categoryName: expenseCategories.name,
        categoryIcon: expenseCategories.icon,
        totalAmount: sum(expenses.amount),
        entryCount: count(),
      })
      .from(expenses)
      .leftJoin(expenseCategories, eq(expenses.categoryId, expenseCategories.id))
      .where(where)
      .groupBy(expenses.categoryId, expenseCategories.name, expenseCategories.icon);

    // By payment method
    const byPaymentMethod = await db
      .select({
        paymentMethod: expenses.paymentMethod,
        totalAmount: sum(expenses.amount),
        entryCount: count(),
      })
      .from(expenses)
      .where(where)
      .groupBy(expenses.paymentMethod);

    // Daily breakdown
    const dailyBreakdown = await db
      .select({
        date: sql<string>`DATE(${expenses.spentAt})`.as("date"),
        totalAmount: sum(expenses.amount),
        entryCount: count(),
      })
      .from(expenses)
      .where(where)
      .groupBy(sql`DATE(${expenses.spentAt})`)
      .orderBy(sql`DATE(${expenses.spentAt})`);

    return ok({
      period,
      start: start.toISOString(),
      end: end.toISOString(),
      totalAmount: Number(stats.totalAmount || 0),
      totalEntries: Number(stats.totalEntries || 0),
      averagePerEntry: Math.round(Number(stats.avgAmount || 0) * 100) / 100,
      byCategory,
      byPaymentMethod,
      dailyBreakdown,
    });
  } catch (error) {
    console.error("GET /api/v1/expenses/summary error:", error);
    return serverError();
  }
});
