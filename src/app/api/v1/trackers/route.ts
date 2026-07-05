/**
 * GET  /api/v1/trackers  — list all tracker types
 * POST /api/v1/trackers  — create a new tracker type
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { trackerTypes } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, created, badRequest, serverError } from "@/lib/api-response";
import { asc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async (request: NextRequest) => {
  try {
    const url = new URL(request.url);
    const activeOnly = url.searchParams.get("active") !== "false";
    const where = activeOnly ? eq(trackerTypes.isActive, true) : undefined;

    const types = await db
      .select()
      .from(trackerTypes)
      .where(where)
      .orderBy(asc(trackerTypes.name));

    return ok(types);
  } catch (error) {
    console.error("GET /api/v1/trackers error:", error);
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
      .insert(trackerTypes)
      .values({
        name: body.name.trim(),
        unit: body.unit ?? null,
        icon: body.icon ?? null,
        color: body.color ?? null,
        schema: body.schema ?? null,
      })
      .returning();

    return created(inserted);
  } catch (error) {
    console.error("POST /api/v1/trackers error:", error);
    return serverError();
  }
});
