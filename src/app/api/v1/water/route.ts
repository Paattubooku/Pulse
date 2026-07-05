/**
 * GET  /api/v1/water      — list water intake entries (paginated, filterable)
 * POST /api/v1/water      — log a new water intake entry
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { waterIntake } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, created, badRequest, serverError } from "@/lib/api-response";
import { parsePagination, paginationMeta } from "@/lib/pagination";
import { parseDateRange } from "@/lib/dates";
import { desc, and, gte, lte, eq, count } from "drizzle-orm";

export const dynamic = "force-dynamic";

// ─── GET: List entries ────────────────────────────────────────────────────────
export const GET = withAuth(async (request: NextRequest) => {
  try {
    const url = new URL(request.url);
    const pagination = parsePagination(url);
    const { start, end } = parseDateRange(url);
    const beverageType = url.searchParams.get("type");

    const conditions = [];
    if (start) conditions.push(gte(waterIntake.loggedAt, start));
    if (end) conditions.push(lte(waterIntake.loggedAt, end));
    if (beverageType) {
      conditions.push(eq(waterIntake.beverageType, beverageType as typeof waterIntake.beverageType.enumValues[number]));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [entries, totalRows] = await Promise.all([
      db
        .select()
        .from(waterIntake)
        .where(where)
        .orderBy(desc(waterIntake.loggedAt))
        .limit(pagination.limit)
        .offset(pagination.offset),
      db
        .select({ count: count() })
        .from(waterIntake)
        .where(where),
    ]);

    const total = Number(totalRows[0].count);
    return ok(entries, paginationMeta(total, pagination));
  } catch (error) {
    console.error("GET /api/v1/water error:", error);
    return serverError();
  }
});

// ─── POST: Log new entry ──────────────────────────────────────────────────────
export const POST = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();

    const amountMl = parseInt(body.amount_ml ?? body.amountMl ?? body.amount, 10);
    if (!amountMl || amountMl <= 0) {
      return badRequest("amount_ml is required and must be a positive integer");
    }

    const entry = {
      amountMl,
      beverageType: body.beverage_type ?? body.beverageType ?? body.type ?? "water",
      temperature: body.temperature ?? null,
      notes: body.notes ?? null,
      loggedAt: body.logged_at ?? body.loggedAt ? new Date(body.logged_at ?? body.loggedAt) : new Date(),
      metadata: body.metadata ?? null,
    };

    const [inserted] = await db.insert(waterIntake).values(entry).returning();
    return created(inserted);
  } catch (error) {
    console.error("POST /api/v1/water error:", error);
    return serverError();
  }
});
