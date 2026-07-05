/**
 * DELETE /api/v1/tags/:id
 * PATCH  /api/v1/tags/:id
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { tags } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, notFound, serverError, noContent } from "@/lib/api-response";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const PATCH = withAuth(async (request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const body = await request.json();

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = body.name.trim();
    if (body.color !== undefined) updates.color = body.color;

    const rows = await db.update(tags).set(updates).where(eq(tags.id, id)).returning();
    if (rows.length === 0) return notFound();
    return ok(rows[0]);
  } catch (error) {
    console.error("PATCH /api/v1/tags/:id error:", error);
    return serverError();
  }
});

export const DELETE = withAuth(async (_request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const rows = await db.delete(tags).where(eq(tags.id, id)).returning({ id: tags.id });
    if (rows.length === 0) return notFound();
    return noContent();
  } catch (error) {
    console.error("DELETE /api/v1/tags/:id error:", error);
    return serverError();
  }
});
