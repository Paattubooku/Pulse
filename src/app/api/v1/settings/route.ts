/**
 * GET  /api/v1/settings       — get all settings
 * PUT  /api/v1/settings       — upsert a single setting { key, value, description? }
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, badRequest, serverError } from "@/lib/api-response";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async () => {
  try {
    const all = await db.select().from(settings);
    // Return as key-value map for convenience
    const map: Record<string, string> = {};
    const full: Array<{ key: string; value: string; description: string | null }> = [];
    for (const s of all) {
      map[s.key] = s.value;
      full.push({ key: s.key, value: s.value, description: s.description });
    }
    return ok({ map, entries: full });
  } catch (error) {
    console.error("GET /api/v1/settings error:", error);
    return serverError();
  }
});

export const PUT = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();

    if (!body.key || typeof body.key !== "string") {
      return badRequest("key is required");
    }
    if (body.value === undefined) {
      return badRequest("value is required");
    }

    const existing = await db
      .select()
      .from(settings)
      .where(eq(settings.key, body.key))
      .limit(1);

    let result;
    if (existing.length > 0) {
      [result] = await db
        .update(settings)
        .set({
          value: String(body.value),
          description: body.description ?? existing[0].description,
          updatedAt: new Date(),
        })
        .where(eq(settings.key, body.key))
        .returning();
    } else {
      [result] = await db
        .insert(settings)
        .values({
          key: body.key,
          value: String(body.value),
          description: body.description ?? null,
        })
        .returning();
    }

    return ok(result);
  } catch (error) {
    console.error("PUT /api/v1/settings error:", error);
    return serverError();
  }
});
