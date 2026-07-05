/**
 * POST /api/v1/quick/expense — Simplified endpoint for iPhone Shortcuts
 *
 * Accepts a minimal payload:
 *   { "amount": 150, "category": "Food" }
 *   { "amount": 50, "category": "Transport", "description": "Uber ride" }
 *   { "amount": 999, "category": "Shopping", "payment": "credit_card", "merchant": "Amazon" }
 *
 * Also accepts query params:
 *   POST /api/v1/quick/expense?amount=150&category=Food&api_key=xxx
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { expenses, expenseCategories } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { created, badRequest, serverError } from "@/lib/api-response";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const url = new URL(request.url);
    const contentType = request.headers.get("content-type") || "";

    let amount: number;
    let categoryName: string | null = null;
    let description: string | null = null;
    let payment = "other";
    let merchant: string | null = null;
    let currency = "INR";
    let notes: string | null = null;

    if (contentType.includes("application/json")) {
      const body = await request.json();
      amount = parseFloat(body.amount ?? 0);
      categoryName = body.category ?? body.category_name ?? null;
      description = body.description ?? body.desc ?? null;
      payment = body.payment ?? body.payment_method ?? "other";
      merchant = body.merchant ?? null;
      currency = body.currency ?? "INR";
      notes = body.notes ?? null;
    } else {
      amount = parseFloat(url.searchParams.get("amount") || "0");
      categoryName = url.searchParams.get("category") || null;
      description = url.searchParams.get("description") || url.searchParams.get("desc") || null;
      payment = url.searchParams.get("payment") || "other";
      merchant = url.searchParams.get("merchant") || null;
      currency = url.searchParams.get("currency") || "INR";
      notes = url.searchParams.get("notes") || null;
    }

    if (isNaN(amount) || amount < 0) {
      return badRequest("amount is required and must be non-negative");
    }

    // Find or create category
    let categoryId: string | null = null;
    if (categoryName) {
      const existing = await db
        .select()
        .from(expenseCategories)
        .where(sql`LOWER(${expenseCategories.name}) = LOWER(${categoryName.trim()})`)
        .limit(1);

      if (existing.length > 0) {
        categoryId = existing[0].id;
      } else {
        const [newCat] = await db
          .insert(expenseCategories)
          .values({ name: categoryName.trim() })
          .returning();
        categoryId = newCat.id;
      }
    }

    const validPayments = [
      "cash", "credit_card", "debit_card", "upi", "bank_transfer", "wallet", "other",
    ];
    if (!validPayments.includes(payment)) payment = "other";

    const [inserted] = await db
      .insert(expenses)
      .values({
        amount: amount.toFixed(2),
        currency: currency as typeof expenses.currency.enumValues[number],
        categoryId,
        description,
        paymentMethod: payment as typeof expenses.paymentMethod.enumValues[number],
        merchant,
        notes,
        spentAt: new Date(),
      })
      .returning();

    return created({
      id: inserted.id,
      amount: inserted.amount,
      currency: inserted.currency,
      category: categoryName,
      description: inserted.description,
      spent_at: inserted.spentAt,
      message: `✅ Logged ₹${amount} expense${categoryName ? ` in ${categoryName}` : ""}`,
    });
  } catch (error) {
    console.error("POST /api/v1/quick/expense error:", error);
    return serverError();
  }
});
