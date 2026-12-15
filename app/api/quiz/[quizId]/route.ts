import { NextResponse } from "next/server";
import { getCurrentUser, getSessionId } from "@/lib/auth";
import { submitAttempt } from "@/lib/queries";

export async function POST(request: Request, { params }: { params: Promise<{ quizId: string }> }) {
  const { quizId } = await params;
  const body = (await request.json().catch(() => null)) as { answers?: number[] } | null;
  if (!body || !Array.isArray(body.answers)) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }
  const user = await getCurrentUser();
  const sessionId = await getSessionId();
  if (!sessionId) return NextResponse.json({ error: "no_session" }, { status: 401 });
  const learnerId = user ? user.id : `guest:${sessionId}`;
  const result = submitAttempt(learnerId, quizId, body.answers.map((n) => (Number.isInteger(n) && n >= 0 && n <= 9 ? n : -1)));
  return NextResponse.json(result);
}
