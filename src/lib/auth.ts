/**
 * Simple API-key authentication for iPhone Shortcuts.
 *
 * Keys are read from the `api_keys` table.  Pass the key via:
 *   • Header `X-API-Key: <key>`
 *   • Query param `?api_key=<key>`
 *
 * For initial bootstrap (no keys in DB yet) you can set
 * `MASTER_API_KEY` in .env — this key always works.
 */

import { db } from "@/db";
import { apiKeys } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function extractApiKey(request: Request): Promise<string | null> {
  // 1. Header
  const headerKey = request.headers.get("X-API-Key");
  if (headerKey) return headerKey;

  // 2. Query param
  const url = new URL(request.url);
  const paramKey = url.searchParams.get("api_key");
  if (paramKey) return paramKey;

  return null;
}

export async function validateApiKey(key: string): Promise<boolean> {
  // Master key bypass
  const master = process.env.MASTER_API_KEY;
  if (master && key === master) return true;

  try {
    const rows = await db
      .select()
      .from(apiKeys)
      .where(eq(apiKeys.key, key))
      .limit(1);

    if (rows.length === 0) return false;

    const row = rows[0];
    if (!row.isActive) return false;

    // Update last used timestamp (fire & forget)
    db.update(apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiKeys.id, row.id))
      .then(() => {})
      .catch(() => {});

    return true;
  } catch {
    return false;
  }
}

export async function authenticateRequest(
  request: Request
): Promise<{ authenticated: boolean; key: string | null }> {
  const key = await extractApiKey(request);
  if (!key) return { authenticated: false, key: null };
  const valid = await validateApiKey(key);
  return { authenticated: valid, key };
}
