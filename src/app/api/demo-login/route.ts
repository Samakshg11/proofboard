import { NextResponse } from "next/server";
import { appOrigin, SESSION_COOKIE, signSession } from "@/lib/session";

export async function GET(request: Request) {
  // Demo login is on by default so the validation cohort can try the editor
  // anywhere; set ALLOW_DEMO_LOGIN=false to turn it off for a real launch.
  if (process.env.ALLOW_DEMO_LOGIN === "false") {
    return NextResponse.json({ error: "Demo login disabled" }, { status: 403 });
  }

  const username = new URL(request.url).searchParams.get("username")?.trim();
  if (!username || !/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
    return NextResponse.json({ error: "Invalid username" }, { status: 400 });
  }

  // Stay on the host that served the request so the session cookie and the
  // redirect target always share an origin.
  const response = NextResponse.redirect(
    new URL(`/dashboard?username=${username}`, appOrigin(request)),
  );
  response.cookies.set(SESSION_COOKIE, signSession(username), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
