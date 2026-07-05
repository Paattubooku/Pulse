/**
 * Script to push database schema to production.
 * Run locally after deployment: npx tsx scripts/push-schema.ts
 * 
 * Make sure DATABASE_URL is set to your production database.
 */

import { execSync } from "child_process";

console.log("🚀 Pushing schema to database...");
console.log("DATABASE_URL:", process.env.DATABASE_URL?.substring(0, 30) + "...");

try {
  execSync("npx drizzle-kit push", { stdio: "inherit" });
  console.log("✅ Schema pushed successfully!");
} catch (error) {
  console.error("❌ Failed to push schema:", error);
  process.exit(1);
}
