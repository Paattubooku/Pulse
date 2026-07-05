/**
 * GET  /api/v1/api-keys  — list all API keys (key values are masked)
 * POST /api/v1/api-keys  — create a new API key
 *
 * This endpoint requires MASTER_API_KEY or an existing valid key.
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { apiKeys } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, created, badRequest, serverError } from "@/lib/api-response";
import { v4 as uuidv4 } from "uuid";
import { asc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async () => {
  try {
    const keys = await db.select().from(apiKeys).orderBy(asc(apiKeys.createdAt));

    // Mask the key value for security
    const masked = keys.map((k) => ({
      ...k,
      key: k.key.substring(0, 8) + "..." + k.key.substring(k.key.length - 4),
    }));

    return ok(masked);
  } catch (error) {
    console.error("GET /api/v1/api-keys error:", error);
    return serverError();
  }
});

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();

    if (!body.name || typeof body.name !== "string") {
      return badRequest("name is required (e.g. 'iPhone Shortcut')");
    }

    const newKey = `pk_${uuidv4().replace(/-/g, "")}`;

    const [inserted] = await db
      .insert(apiKeys)
      .values({
        name: body.name.trim(),
        key: newKey,
      })
      .returning();

    // Return the FULL key only on creation — it won't be shown again
    return created(inserted);
  } catch (error) {
    console.error("POST /api/v1/api-keys error:", error);
    return serverError();
  }
});
