/**
 * Higher-order function that wraps an API route handler with authentication.
 * Usage:
 *   export const GET = withAuth(async (request) => { ... });
 */

import { authenticateRequest } from "@/lib/auth";
import { unauthorized, serverError } from "@/lib/api-response";
import { NextRequest } from "next/server";

type RouteHandler = (
  request: NextRequest,
  context: { params: Promise<Record<string, string>> }
) => Promise<Response>;

export function withAuth(handler: RouteHandler): RouteHandler {
  return async (request, context) => {
    try {
      const { authenticated } = await authenticateRequest(request);
      if (!authenticated) {
        return unauthorized("Invalid or missing API key");
      }
      return handler(request, context);
    } catch (error) {
      console.error("Auth middleware error:", error);
      return serverError();
    }
  };
}
