/**
 * GET    /api/v1/expenses/:id
 * PATCH  /api/v1/expenses/:id
 * DELETE /api/v1/expenses/:id
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, notFound, badRequest, serverError, noContent } from "@/lib/api-response";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async (_request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const rows = await db.select().from(expenses).where(eq(expenses.id, id)).limit(1);
    if (rows.length === 0) return notFound("Expense not found");
    return ok(rows[0]);
  } catch (error) {
    console.error("GET /api/v1/expenses/:id error:", error);
    return serverError();
  }
});

export const PATCH = withAuth(async (request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const body = await request.json();

    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if (body.amount !== undefined) {
      const val = parseFloat(body.amount);
      if (isNaN(val) || val < 0) return badRequest("amount must be non-negative");
      updates.amount = val.toFixed(2);
    }
    if (body.currency !== undefined) updates.currency = body.currency;
    if (body.category_id !== undefined || body.categoryId !== undefined)
      updates.categoryId = body.category_id ?? body.categoryId;
    if (body.description !== undefined) updates.description = body.description;
    if (body.payment_method !== undefined || body.paymentMethod !== undefined)
      updates.paymentMethod = body.payment_method ?? body.paymentMethod;
    if (body.merchant !== undefined) updates.merchant = body.merchant;
    if (body.is_recurring !== undefined || body.isRecurring !== undefined)
      updates.isRecurring = body.is_recurring ?? body.isRecurring;
    if (body.recurrence !== undefined) updates.recurrence = body.recurrence;
    if (body.notes !== undefined) updates.notes = body.notes;
    if (body.spent_at !== undefined || body.spentAt !== undefined)
      updates.spentAt = new Date(body.spent_at ?? body.spentAt);
    if (body.metadata !== undefined) updates.metadata = body.metadata;

    const rows = await db
      .update(expenses)
      .set(updates)
      .where(eq(expenses.id, id))
      .returning();

    if (rows.length === 0) return notFound("Expense not found");
    return ok(rows[0]);
  } catch (error) {
    console.error("PATCH /api/v1/expenses/:id error:", error);
    return serverError();
  }
});

export const DELETE = withAuth(async (_request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const rows = await db
      .delete(expenses)
      .where(eq(expenses.id, id))
      .returning({ id: expenses.id });
    if (rows.length === 0) return notFound("Expense not found");
    return noContent();
  } catch (error) {
    console.error("DELETE /api/v1/expenses/:id error:", error);
    return serverError();
  }
});
