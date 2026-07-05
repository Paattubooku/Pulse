/**
 * GET    /api/v1/water/:id  — get a single entry
 * PATCH  /api/v1/water/:id  — update an entry
 * DELETE /api/v1/water/:id  — delete an entry
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { waterIntake } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, notFound, badRequest, serverError, noContent } from "@/lib/api-response";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

// ─── GET ──────────────────────────────────────────────────────────────────────
export const GET = withAuth(async (_request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const rows = await db.select().from(waterIntake).where(eq(waterIntake.id, id)).limit(1);
    if (rows.length === 0) return notFound("Water intake entry not found");
    return ok(rows[0]);
  } catch (error) {
    console.error("GET /api/v1/water/:id error:", error);
    return serverError();
  }
});

// ─── PATCH ────────────────────────────────────────────────────────────────────
export const PATCH = withAuth(async (request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const body = await request.json();

    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if (body.amount_ml !== undefined || body.amountMl !== undefined) {
      const val = parseInt(body.amount_ml ?? body.amountMl, 10);
      if (!val || val <= 0) return badRequest("amount_ml must be positive");
      updates.amountMl = val;
    }
    if (body.beverage_type !== undefined || body.beverageType !== undefined) {
      updates.beverageType = body.beverage_type ?? body.beverageType;
    }
    if (body.temperature !== undefined) updates.temperature = body.temperature;
    if (body.notes !== undefined) updates.notes = body.notes;
    if (body.logged_at !== undefined || body.loggedAt !== undefined) {
      updates.loggedAt = new Date(body.logged_at ?? body.loggedAt);
    }
    if (body.metadata !== undefined) updates.metadata = body.metadata;

    const rows = await db
      .update(waterIntake)
      .set(updates)
      .where(eq(waterIntake.id, id))
      .returning();

    if (rows.length === 0) return notFound("Water intake entry not found");
    return ok(rows[0]);
  } catch (error) {
    console.error("PATCH /api/v1/water/:id error:", error);
    return serverError();
  }
});

// ─── DELETE ───────────────────────────────────────────────────────────────────
export const DELETE = withAuth(async (_request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const rows = await db
      .delete(waterIntake)
      .where(eq(waterIntake.id, id))
      .returning({ id: waterIntake.id });

    if (rows.length === 0) return notFound("Water intake entry not found");
    return noContent();
  } catch (error) {
    console.error("DELETE /api/v1/water/:id error:", error);
    return serverError();
  }
});
