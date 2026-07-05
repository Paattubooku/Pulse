/**
 * GET  /api/v1/expenses  — list expenses (paginated, filterable)
 * POST /api/v1/expenses  — log a new expense
 *
 * Filters: category_id, payment_method, start, end, min_amount, max_amount, recurring
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { expenses, expenseCategories } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, created, badRequest, serverError } from "@/lib/api-response";
import { parsePagination, paginationMeta } from "@/lib/pagination";
import { parseDateRange } from "@/lib/dates";
import { desc, and, gte, lte, eq, count, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async (request: NextRequest) => {
  try {
    const url = new URL(request.url);
    const pagination = parsePagination(url);
    const { start, end } = parseDateRange(url);
    const categoryId = url.searchParams.get("category_id") || url.searchParams.get("categoryId");
    const paymentMethod = url.searchParams.get("payment_method") || url.searchParams.get("paymentMethod");
    const recurring = url.searchParams.get("recurring");
    const minAmount = url.searchParams.get("min_amount");
    const maxAmount = url.searchParams.get("max_amount");

    const conditions = [];
    if (start) conditions.push(gte(expenses.spentAt, start));
    if (end) conditions.push(lte(expenses.spentAt, end));
    if (categoryId) conditions.push(eq(expenses.categoryId, categoryId));
    if (paymentMethod) {
      conditions.push(eq(expenses.paymentMethod, paymentMethod as typeof expenses.paymentMethod.enumValues[number]));
    }
    if (recurring === "true") conditions.push(eq(expenses.isRecurring, true));
    if (recurring === "false") conditions.push(eq(expenses.isRecurring, false));
    if (minAmount) conditions.push(gte(expenses.amount, minAmount));
    if (maxAmount) conditions.push(lte(expenses.amount, maxAmount));

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [entries, totalRows] = await Promise.all([
      db
        .select({
          id: expenses.id,
          amount: expenses.amount,
          currency: expenses.currency,
          categoryId: expenses.categoryId,
          categoryName: expenseCategories.name,
          categoryIcon: expenseCategories.icon,
          description: expenses.description,
          paymentMethod: expenses.paymentMethod,
          merchant: expenses.merchant,
          isRecurring: expenses.isRecurring,
          recurrence: expenses.recurrence,
          notes: expenses.notes,
          spentAt: expenses.spentAt,
          metadata: expenses.metadata,
          createdAt: expenses.createdAt,
          updatedAt: expenses.updatedAt,
        })
        .from(expenses)
        .leftJoin(expenseCategories, eq(expenses.categoryId, expenseCategories.id))
        .where(where)
        .orderBy(desc(expenses.spentAt))
        .limit(pagination.limit)
        .offset(pagination.offset),
      db.select({ count: count() }).from(expenses).where(where),
    ]);

    const total = Number(totalRows[0].count);
    return ok(entries, paginationMeta(total, pagination));
  } catch (error) {
    console.error("GET /api/v1/expenses error:", error);
    return serverError();
  }
});

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();

    const amount = parseFloat(body.amount);
    if (isNaN(amount) || amount < 0) {
      return badRequest("amount is required and must be a non-negative number");
    }

    // Look up category by name if category_name provided instead of category_id
    let categoryId = body.category_id ?? body.categoryId ?? null;
    const categoryName = body.category_name ?? body.categoryName ?? body.category;
    if (!categoryId && categoryName) {
      // Try to find or create the category
      const existing = await db
        .select()
        .from(expenseCategories)
        .where(sql`LOWER(${expenseCategories.name}) = LOWER(${categoryName.trim()})`)
        .limit(1);

      if (existing.length > 0) {
        categoryId = existing[0].id;
      } else {
        // Auto-create category
        const [newCat] = await db
          .insert(expenseCategories)
          .values({ name: categoryName.trim() })
          .returning();
        categoryId = newCat.id;
      }
    }

    const entry = {
      amount: amount.toFixed(2),
      currency: body.currency ?? "INR",
      categoryId,
      description: body.description ?? null,
      paymentMethod: body.payment_method ?? body.paymentMethod ?? "other",
      merchant: body.merchant ?? null,
      isRecurring: body.is_recurring ?? body.isRecurring ?? false,
      recurrence: body.recurrence ?? "none",
      notes: body.notes ?? null,
      spentAt: body.spent_at ?? body.spentAt ? new Date(body.spent_at ?? body.spentAt) : new Date(),
      metadata: body.metadata ?? null,
    };

    const [inserted] = await db.insert(expenses).values(entry).returning();
    return created(inserted);
  } catch (error) {
    console.error("POST /api/v1/expenses error:", error);
    return serverError();
  }
});
