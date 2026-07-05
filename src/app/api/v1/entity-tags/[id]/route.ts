/**
 * DELETE /api/v1/entity-tags/:id — remove a tag from an entity
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { entityTags } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { notFound, serverError, noContent } from "@/lib/api-response";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const DELETE = withAuth(async (_request: NextRequest, { params }) => {
  try {
    const { id } = await params;
    const rows = await db
      .delete(entityTags)
      .where(eq(entityTags.id, id))
      .returning({ id: entityTags.id });
    if (rows.length === 0) return notFound();
    return noContent();
  } catch (error) {
    console.error("DELETE /api/v1/entity-tags/:id error:", error);
    return serverError();
  }
});
