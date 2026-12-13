import { NextResponse } from "next/server";
import { sessionUserFromRequest } from "@/lib/session";

export const runtime = "nodejs";

/** Lets a client confirm the API can read the same session the page rendered. */
export async function GET(request: Request) {
  const user = sessionUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ username: null }, { status: 401 });
  }
  return NextResponse.json(
    { username: user },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
