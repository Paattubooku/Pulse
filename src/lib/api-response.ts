/**
 * Standardised JSON response envelope for all API routes.
 *
 * Every response follows:
 * { success: boolean, data?: T, error?: string, meta?: object }
 */

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: Record<string, unknown>;
}

export function ok<T>(data: T, meta?: Record<string, unknown>, status = 200) {
  const body: ApiEnvelope<T> = { success: true, data };
  if (meta) body.meta = meta;
  return Response.json(body, { status });
}

export function created<T>(data: T) {
  return ok(data, undefined, 201);
}

export function noContent() {
  return new Response(null, { status: 204 });
}

export function badRequest(error: string) {
  return Response.json({ success: false, error } satisfies ApiEnvelope, {
    status: 400,
  });
}

export function unauthorized(error = "Unauthorized") {
  return Response.json({ success: false, error } satisfies ApiEnvelope, {
    status: 401,
  });
}

export function notFound(error = "Not found") {
  return Response.json({ success: false, error } satisfies ApiEnvelope, {
    status: 404,
  });
}

export function serverError(error = "Internal server error") {
  return Response.json({ success: false, error } satisfies ApiEnvelope, {
    status: 500,
  });
}
