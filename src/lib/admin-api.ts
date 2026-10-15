import "server-only";
import { NextResponse } from "next/server";
import { getAdmin, isSameOrigin, type AdminIdentity } from "./admin-auth";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

/**
 * Every admin API route starts with this. It checks the session against the
 * database (the middleware only checks that a cookie exists) and, for anything
 * that changes data, that the request came from our own site.
 */
export async function guardAdminApi(req: Request): Promise<AdminIdentity | NextResponse> {
  const admin = await getAdmin();
  if (!admin) return json({ error: "Not signed in." }, 401);

  if (req.method !== "GET" && req.method !== "HEAD" && !isSameOrigin(req)) {
    return json({ error: "Request blocked." }, 403);
  }
  return admin;
}

export const isResponse = (v: unknown): v is NextResponse => v instanceof NextResponse;
