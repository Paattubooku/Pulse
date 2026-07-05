/**
 * GET  /api/v1/tags  — list all tags
 * POST /api/v1/tags  — create a tag
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { tags } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, created, badRequest, serverError } from "@/lib/api-response";
import { asc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async () => {
  try {
    const allTags = await db.select().from(tags).orderBy(asc(tags.name));
    return ok(allTags);
  } catch (error) {
    console.error("GET /api/v1/tags error:", error);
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
      .insert(tags)
      .values({ name: body.name.trim(), color: body.color ?? null })
      .returning();

    return created(inserted);
  } catch (error) {
    console.error("POST /api/v1/tags error:", error);
    return serverError();
  }
});
