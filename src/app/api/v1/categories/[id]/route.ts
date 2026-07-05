/**
 * GET    /api/v1/categories/:id
 * PATCH  /api/v1/categories/:id
 * DELETE /api/v1/categories/:id
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { expenseCategories } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, notFound, serverError, noContent } from "@/lib/api-response";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async (_request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const rows = await db
      .select()
      .from(expenseCategories)
      .where(eq(expenseCategories.id, id))
      .limit(1);
    if (rows.length === 0) return notFound();
    return ok(rows[0]);
  } catch (error) {
    console.error("GET /api/v1/categories/:id error:", error);
    return serverError();
  }
});

export const PATCH = withAuth(async (request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const body = await request.json();

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = body.name.trim();
    if (body.icon !== undefined) updates.icon = body.icon;
    if (body.color !== undefined) updates.color = body.color;
    if (body.parent_id !== undefined || body.parentId !== undefined)
      updates.parentId = body.parent_id ?? body.parentId;
    if (body.is_active !== undefined || body.isActive !== undefined)
      updates.isActive = body.is_active ?? body.isActive;
    if (body.sort_order !== undefined || body.sortOrder !== undefined)
      updates.sortOrder = body.sort_order ?? body.sortOrder;

    const rows = await db
      .update(expenseCategories)
      .set(updates)
      .where(eq(expenseCategories.id, id))
      .returning();

    if (rows.length === 0) return notFound();
    return ok(rows[0]);
  } catch (error) {
    console.error("PATCH /api/v1/categories/:id error:", error);
    return serverError();
  }
});

export const DELETE = withAuth(async (_request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const rows = await db
      .delete(expenseCategories)
      .where(eq(expenseCategories.id, id))
      .returning({ id: expenseCategories.id });
    if (rows.length === 0) return notFound();
    return noContent();
  } catch (error) {
    console.error("DELETE /api/v1/categories/:id error:", error);
    return serverError();
  }
});
