/**
 * POST /api/v1/quick/water — Simplified endpoint for iPhone Shortcuts
 *
 * Accepts a minimal payload:
 *   { "ml": 250 }
 *   { "ml": 350, "type": "coffee" }
 *   { "ml": 500, "type": "water", "notes": "After workout" }
 *
 * Also accepts query params for even simpler Shortcuts:
 *   POST /api/v1/quick/water?ml=250&type=water&api_key=xxx
 */

import { NextRequest } from "next/server";
import { db } from "@/db";
import { waterIntake } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { created, badRequest, serverError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const url = new URL(request.url);

    // Try body first, fall back to query params
    let ml: number;
    let type = "water";
    let notes: string | null = null;

    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const body = await request.json();
      ml = parseInt(body.ml ?? body.amount_ml ?? body.amount ?? 0, 10);
      type = body.type ?? body.beverage_type ?? "water";
      notes = body.notes ?? null;
    } else {
      ml = parseInt(url.searchParams.get("ml") || url.searchParams.get("amount") || "0", 10);
      type = url.searchParams.get("type") || "water";
      notes = url.searchParams.get("notes") || null;
    }

    if (!ml || ml <= 0) {
      return badRequest("ml is required and must be positive");
    }

    const validTypes = ["water", "tea", "coffee", "juice", "soda", "milk", "smoothie", "other"];
    if (!validTypes.includes(type)) type = "other";

    const [inserted] = await db
      .insert(waterIntake)
      .values({
        amountMl: ml,
        beverageType: type as typeof waterIntake.beverageType.enumValues[number],
        notes,
        loggedAt: new Date(),
      })
      .returning();

    return created({
      id: inserted.id,
      amount_ml: inserted.amountMl,
      type: inserted.beverageType,
      logged_at: inserted.loggedAt,
      message: `✅ Logged ${ml}ml of ${type}`,
    });
  } catch (error) {
    console.error("POST /api/v1/quick/water error:", error);
    return serverError();
  }
});
