import { NextResponse } from "next/server";
import { sessionUserFromRequest } from "@/lib/session";
import { listApplications } from "@/lib/store";

export async function GET(request: Request) {
  const user = sessionUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const applications = await listApplications(user);
  const now = Date.now();
  const week = 7 * 24 * 60 * 60 * 1000;

  const followUps = applications.filter((application) => {
    const stale = now - new Date(application.updatedAt).getTime() > week;
    const deadlineSoon = application.deadline
      ? new Date(application.deadline).getTime() - now < week
      : false;
    return (application.status === "applied" && stale) || deadlineSoon;
  });

  return NextResponse.json({ followUps });
}
