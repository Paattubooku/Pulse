import { db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    return Response.json(
      {
        ok: false,
        error: "DATABASE_URL environment variable is not set",
        hint: "Add DATABASE_URL in your Vercel environment variables",
      },
      { status: 500 }
    );
  }

  // Mask sensitive parts of the URL
  let maskedUrl = databaseUrl;
  try {
    const url = new URL(databaseUrl);
    maskedUrl = `${url.protocol}//${url.hostname}:${url.port || ""}/${url.pathname.substring(1) || "database"}`;
  } catch {
    maskedUrl = databaseUrl.substring(0, 40) + "...";
  }

  try {
    const result = await db.execute(sql`select 1 as val`);
    return Response.json({
      ok: true,
      database: maskedUrl,
      rows: result.rows,
    });
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    return Response.json(
      {
        ok: false,
        error: "Database connection failed",
        message: error.message,
        database: maskedUrl,
        hint: "Check that your DATABASE_URL is correct and the database exists",
      },
      { status: 500 }
    );
  }
}
