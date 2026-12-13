import { NextResponse } from "next/server";
import { appOrigin, githubAuthUrl, newState, STATE_COOKIE } from "@/lib/session";

export async function GET(request: Request) {
  const origin = appOrigin(request);
  const state = newState();
  const url = githubAuthUrl(state, origin);

  if (!url) {
    return NextResponse.redirect(new URL("/?error=oauth-not-configured", origin));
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
