import { NextResponse } from "next/server";
import { appOrigin, SESSION_COOKIE } from "@/lib/session";

export async function GET(request: Request) {
  const response = NextResponse.redirect(new URL("/", appOrigin(request)));
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
