import { NextResponse } from "next/server";
import { githubAuthUrl, newState, STATE_COOKIE } from "@/lib/session";

export async function GET() {
  const state = newState();
  const url = githubAuthUrl(state);

  if (!url) {
    return NextResponse.redirect(new URL("/?error=oauth-not-configured", process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"));
  }

  const response = NextResponse.redirect(url);
  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return response;
}
