/**
 * POST /api/v1/seed — Seed initial data (categories, settings, etc.)
 * This is idempotent — safe to call multiple times.
 */

import { db } from "@/db";
import { expenseCategories, settings } from "@/db/schema";
import { withAuth } from "@/lib/with-auth";
import { ok, serverError } from "@/lib/api-response";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const DEFAULT_CATEGORIES = [
  { name: "Food & Dining", icon: "🍔", color: "#FF6B6B", sortOrder: 1 },
  { name: "Groceries", icon: "🛒", color: "#4ECDC4", sortOrder: 2 },
  { name: "Transport", icon: "🚗", color: "#45B7D1", sortOrder: 3 },
  { name: "Shopping", icon: "🛍️", color: "#96CEB4", sortOrder: 4 },
  { name: "Entertainment", icon: "🎬", color: "#FFEAA7", sortOrder: 5 },
  { name: "Bills & Utilities", icon: "📱", color: "#DDA0DD", sortOrder: 6 },
  { name: "Health", icon: "💊", color: "#98D8C8", sortOrder: 7 },
  { name: "Education", icon: "📚", color: "#F7DC6F", sortOrder: 8 },
  { name: "Subscriptions", icon: "🔄", color: "#BB8FCE", sortOrder: 9 },
  { name: "Travel", icon: "✈️", color: "#85C1E9", sortOrder: 10 },
  { name: "Personal Care", icon: "💇", color: "#F0B27A", sortOrder: 11 },
  { name: "Gifts", icon: "🎁", color: "#F1948A", sortOrder: 12 },
  { name: "Investments", icon: "📈", color: "#82E0AA", sortOrder: 13 },
  { name: "Miscellaneous", icon: "📦", color: "#AEB6BF", sortOrder: 14 },
];

const DEFAULT_SETTINGS = [
  { key: "daily_water_goal_ml", value: "3000", description: "Daily water intake goal in milliliters" },
  { key: "default_currency", value: "INR", description: "Default currency for expenses" },
  { key: "timezone", value: "Asia/Kolkata", description: "User timezone for date calculations" },
  { key: "monthly_budget", value: "50000", description: "Monthly expense budget" },
];

export const POST = withAuth(async () => {
  try {
    let categoriesAdded = 0;
    let settingsAdded = 0;

    // Seed categories (skip existing)
    for (const cat of DEFAULT_CATEGORIES) {
      const existing = await db
        .select({ id: expenseCategories.id })
        .from(expenseCategories)
        .where(sql`LOWER(${expenseCategories.name}) = LOWER(${cat.name})`)
        .limit(1);

      if (existing.length === 0) {
        await db.insert(expenseCategories).values(cat);
        categoriesAdded++;
      }
    }

    // Seed settings (skip existing)
    for (const setting of DEFAULT_SETTINGS) {
      const existing = await db
        .select({ id: settings.id })
        .from(settings)
        .where(sql`${settings.key} = ${setting.key}`)
        .limit(1);

      if (existing.length === 0) {
        await db.insert(settings).values(setting);
        settingsAdded++;
      }
    }

    return ok({
      message: "Seed complete",
      categoriesAdded,
      settingsAdded,
    });
  } catch (error) {
    console.error("POST /api/v1/seed error:", error);
    return serverError();
  }
});
