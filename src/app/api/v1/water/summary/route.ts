/**
 * GET /api/v1/water/summary  — daily/weekly/monthly water intake summary
 *
 * Query params:
 *   period = today | week | month | custom
 *   start  = ISO date (for custom period)
 *   end    = ISO date (for custom period)
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { waterIntake } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, serverError } from "@/lib/api-response";
import { startOfDay, endOfDay, startOfWeek, startOfMonth } from "@/lib/dates";
import { and, gte, lte, sum, count, avg, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export const GET = withAuth(async (request: NextRequest) => {
  try {
    const url = new URL(request.url);
    const period = url.searchParams.get("period") || "today";
    const now = new Date();

    let start: Date;
    let end: Date;

    switch (period) {
      case "today":
        start = startOfDay(now);
        end = endOfDay(now);
        break;
      case "week":
        start = startOfWeek(now);
        end = endOfDay(now);
        break;
      case "month":
        start = startOfMonth(now);
        end = endOfDay(now);
        break;
      case "custom": {
        const s = url.searchParams.get("start") || url.searchParams.get("from");
        const e = url.searchParams.get("end") || url.searchParams.get("to");
        start = s ? new Date(s) : startOfDay(now);
        end = e ? new Date(e) : endOfDay(now);
        break;
      }
      default:
        start = startOfDay(now);
        end = endOfDay(now);
    }

    const where = and(gte(waterIntake.loggedAt, start), lte(waterIntake.loggedAt, end));

    // Aggregate stats
    const [stats] = await db
      .select({
        totalMl: sum(waterIntake.amountMl),
        totalEntries: count(),
        avgMl: avg(waterIntake.amountMl),
      })
      .from(waterIntake)
      .where(where);

    // Breakdown by beverage type
    const breakdown = await db
      .select({
        beverageType: waterIntake.beverageType,
        totalMl: sum(waterIntake.amountMl),
        entryCount: count(),
      })
      .from(waterIntake)
      .where(where)
      .groupBy(waterIntake.beverageType);

    // Daily breakdown (for week/month periods)
    const dailyBreakdown =
      period !== "today"
        ? await db
            .select({
              date: sql<string>`DATE(${waterIntake.loggedAt})`.as("date"),
              totalMl: sum(waterIntake.amountMl),
              entryCount: count(),
            })
            .from(waterIntake)
            .where(where)
            .groupBy(sql`DATE(${waterIntake.loggedAt})`)
            .orderBy(sql`DATE(${waterIntake.loggedAt})`)
        : [];

    return ok({
      period,
      start: start.toISOString(),
      end: end.toISOString(),
      totalMl: Number(stats.totalMl || 0),
      totalEntries: Number(stats.totalEntries || 0),
      averageMlPerEntry: Math.round(Number(stats.avgMl || 0)),
      breakdown,
      dailyBreakdown,
    });
  } catch (error) {
    console.error("GET /api/v1/water/summary error:", error);
    return serverError();
  }
});
