/**
 * GET  /api/v1/categories  — list all expense categories
 * POST /api/v1/categories  — create a new category
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { expenseCategories } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, created, badRequest, serverError } from "@/lib/api-response";
import { asc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async (request: NextRequest) => {
  try {
    const url = new URL(request.url);
    const activeOnly = url.searchParams.get("active") !== "false";

    const conditions = activeOnly ? eq(expenseCategories.isActive, true) : undefined;

    const categories = await db
      .select()
      .from(expenseCategories)
      .where(conditions)
      .orderBy(asc(expenseCategories.sortOrder), asc(expenseCategories.name));

    return ok(categories);
  } catch (error) {
    console.error("GET /api/v1/categories error:", error);
    return serverError();
  }
});

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();

    if (!body.name || typeof body.name !== "string") {
      return badRequest("name is required");
    }

    const [inserted] = await db
      .insert(expenseCategories)
      .values({
        name: body.name.trim(),
        icon: body.icon ?? null,
        color: body.color ?? null,
        parentId: body.parent_id ?? body.parentId ?? null,
        sortOrder: body.sort_order ?? body.sortOrder ?? 0,
      })
      .returning();

    return created(inserted);
  } catch (error) {
    console.error("POST /api/v1/categories error:", error);
    return serverError();
  }
});
