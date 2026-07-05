/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  PULSE — Production Setup Script
 * ────────────────────────────────────────────────────────────────────────────
 * 
 * This script helps you set up your production database on Vercel.
 * 
 * USAGE:
 *   1. Set your DATABASE_URL as an environment variable:
 *      Windows CMD:    set DATABASE_URL=postgresql://...
 *      Windows PS:     $env:DATABASE_URL="postgresql://..."
 *      Mac/Linux:      export DATABASE_URL="postgresql://..."
 *
 *   2. Run this script:
 *      npx tsx scripts/setup-production.ts
 *
 *   3. It will push your schema and create default data.
 * ────────────────────────────────────────────────────────────────────────────
 */

import { execSync } from "child_process";

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.log("❌ ERROR: DATABASE_URL is not set!");
  console.log("");
  console.log(" Step 1: Get your database connection string from Neon/Supabase");
  console.log("   It looks like: postgresql://user:pass@host:5432/dbname?sslmode=require");
  console.log("");
  console.log("📋 Step 2: Set it as an environment variable:");
  console.log("");
  console.log("   Windows CMD:");
  console.log('     set DATABASE_URL=postgresql://user:pass@host:5432/dbname?sslmode=require');
  console.log("");
  console.log("   Windows PowerShell:");
  console.log('     $env:DATABASE_URL="postgresql://user:pass@host:5432/dbname?sslmode=require"');
  console.log("");
  console.log("   Mac/Linux:");
  console.log('     export DATABASE_URL="postgresql://user:pass@host:5432/dbname?sslmode=require"');
  console.log("");
  console.log(" Step 3: Run this script again");
  process.exit(1);
}

console.log("🔗 Connecting to: " + DATABASE_URL.substring(0, 30) + "...");
console.log("");

// ─── Step 1: Push Schema ────────────────────────────────────────────────────
console.log("📦 Step 1/2: Pushing database schema...");
try {
  execSync("npx drizzle-kit push", {
    env: { ...process.env, DATABASE_URL },
    stdio: "inherit",
  });
  console.log("✅ Schema pushed successfully!");
} catch (error) {
  console.log("❌ Failed to push schema!");
  console.log("");
  console.log("🔧 Possible fixes:");
  console.log("   1. Check your DATABASE_URL is correct");
  console.log("   2. Make sure the database exists in your cloud provider");
  console.log("   3. For Neon: Create a database in your project first");
  console.log("   4. For Supabase: Use the Transaction Pooler or Direct Connection URL");
  console.log("");
  process.exit(1);
}

// ─── Step 2: Summary ────────────────────────────────────────────────────────
console.log("");
console.log("═══════════════════════════════════════════════════════════════");
console.log("✅ PRODUCTION DATABASE IS READY!");
console.log("═══════════════════════════════════════════════════════════════");
console.log("");
console.log(" Next steps:");
console.log("");
console.log("1. In Vercel Dashboard → Settings → Environment Variables:");
console.log("   - Set DATABASE_URL to: " + DATABASE_URL.substring(0, 40) + "...");
console.log("   - Set MASTER_API_KEY to a random string (or use your existing one)");
console.log("");
console.log("2. Redeploy on Vercel:");
console.log("   - Go to Deployments tab → click ... on latest deployment → Redeploy");
console.log("");
console.log("3. After redeploy, visit your site and go to Settings:");
console.log("   - Enter your MASTER_API_KEY");
console.log("   - Click 'Seed Default Data'");
console.log("");
console.log("4. Start tracking! 🎉");
console.log("");
