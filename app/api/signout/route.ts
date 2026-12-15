import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, getSessionId, signOut } from "@/lib/auth";

export async function POST(request: Request) {
  const sessionId = await getSessionId();
  if (sessionId) signOut(sessionId);
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
