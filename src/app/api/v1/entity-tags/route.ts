/**
 * GET  /api/v1/entity-tags?entity_type=expense&entity_id=...
 * POST /api/v1/entity-tags  — attach a tag to an entity
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { entityTags, tags } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, created, badRequest, serverError } from "@/lib/api-response";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async (request: NextRequest) => {
  try {
    const url = new URL(request.url);
    const entityType = url.searchParams.get("entity_type") || url.searchParams.get("entityType");
    const entityId = url.searchParams.get("entity_id") || url.searchParams.get("entityId");

    if (!entityType || !entityId) {
      return badRequest("entity_type and entity_id are required");
    }

    const result = await db
      .select({
        id: entityTags.id,
        tagId: entityTags.tagId,
        tagName: tags.name,
        tagColor: tags.color,
        entityType: entityTags.entityType,
        entityId: entityTags.entityId,
      })
      .from(entityTags)
      .innerJoin(tags, eq(entityTags.tagId, tags.id))
      .where(and(eq(entityTags.entityType, entityType), eq(entityTags.entityId, entityId)));

    return ok(result);
  } catch (error) {
    console.error("GET /api/v1/entity-tags error:", error);
    return serverError();
  }
});

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();

    const tagId = body.tag_id ?? body.tagId;
    const entityType = body.entity_type ?? body.entityType;
    const entityId = body.entity_id ?? body.entityId;

    if (!tagId || !entityType || !entityId) {
      return badRequest("tag_id, entity_type, and entity_id are required");
    }

    const [inserted] = await db
      .insert(entityTags)
      .values({ tagId, entityType, entityId })
      .returning();

    return created(inserted);
  } catch (error) {
    console.error("POST /api/v1/entity-tags error:", error);
    return serverError();
  }
});
