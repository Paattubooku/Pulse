/**
 * GET  /api/v1/trackers/entries?tracker_type_id=...
 * POST /api/v1/trackers/entries
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { trackerEntries, trackerTypes } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, created, badRequest, serverError } from "@/lib/api-response";
import { parsePagination, paginationMeta } from "@/lib/pagination";
import { parseDateRange } from "@/lib/dates";
import { desc, and, gte, lte, eq, count } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async (request: NextRequest) => {
  try {
    const url = new URL(request.url);
    const pagination = parsePagination(url);
    const { start, end } = parseDateRange(url);
    const trackerTypeId =
      url.searchParams.get("tracker_type_id") || url.searchParams.get("trackerTypeId");

    const conditions = [];
    if (trackerTypeId) conditions.push(eq(trackerEntries.trackerTypeId, trackerTypeId));
    if (start) conditions.push(gte(trackerEntries.loggedAt, start));
    if (end) conditions.push(lte(trackerEntries.loggedAt, end));

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [entries, totalRows] = await Promise.all([
      db
        .select({
          id: trackerEntries.id,
          trackerTypeId: trackerEntries.trackerTypeId,
          trackerName: trackerTypes.name,
          trackerUnit: trackerTypes.unit,
          value: trackerEntries.value,
          data: trackerEntries.data,
          notes: trackerEntries.notes,
          loggedAt: trackerEntries.loggedAt,
          metadata: trackerEntries.metadata,
          createdAt: trackerEntries.createdAt,
        })
        .from(trackerEntries)
        .leftJoin(trackerTypes, eq(trackerEntries.trackerTypeId, trackerTypes.id))
        .where(where)
        .orderBy(desc(trackerEntries.loggedAt))
        .limit(pagination.limit)
        .offset(pagination.offset),
      db.select({ count: count() }).from(trackerEntries).where(where),
    ]);

    const total = Number(totalRows[0].count);
    return ok(entries, paginationMeta(total, pagination));
  } catch (error) {
    console.error("GET /api/v1/trackers/entries error:", error);
    return serverError();
  }
});

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();

    const trackerTypeId = body.tracker_type_id ?? body.trackerTypeId;
    if (!trackerTypeId) {
      return badRequest("tracker_type_id is required");
    }

    const [inserted] = await db
      .insert(trackerEntries)
      .values({
        trackerTypeId,
        value: body.value !== undefined ? String(body.value) : null,
        data: body.data ?? null,
        notes: body.notes ?? null,
        loggedAt: body.logged_at ?? body.loggedAt ? new Date(body.logged_at ?? body.loggedAt) : new Date(),
        metadata: body.metadata ?? null,
      })
      .returning();

    return created(inserted);
  } catch (error) {
    console.error("POST /api/v1/trackers/entries error:", error);
    return serverError();
  }
});
