"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, ensureGuestSession, getCurrentUser, getSessionId, newSessionId, signIn } from "@/lib/auth";
import { addQuestion, completeLesson, ensureQuiz, enrol, setLessonPublished } from "@/lib/queries";

export async function signInAction(_prev: { error?: string } | null, formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const result = signIn(email, password);
  if (!result) return { error: "البريد أو كلمة المرور غير صحيحة." };
  const store = await cookies();
  store.set(SESSION_COOKIE, result.sessionId, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
  redirect(result.user.role === "student" ? "/dashboard" : "/teacher");
}

export async function guestAction() {
  const sessionId = newSessionId();
  ensureGuestSession(sessionId);
  const store = await cookies();
  store.set(SESSION_COOKIE, sessionId, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 6 });
  redirect("/dashboard");
}

export async function enrolAction(formData: FormData) {
  const subjectId = String(formData.get("subjectId") ?? "");
  const user = await getCurrentUser();
  const sessionId = await getSessionId();
  if (!sessionId) redirect("/signin");
  enrol(user ? user.id : `guest:${sessionId}`, subjectId);
  redirect(`/subjects/${subjectId}`);
}

export async function completeLessonAction(formData: FormData) {
  const lessonId = String(formData.get("lessonId") ?? "");
  const user = await getCurrentUser();
  const sessionId = await getSessionId();
  if (!sessionId) redirect("/signin");
  completeLesson(user ? user.id : `guest:${sessionId}`, lessonId);
  const next = String(formData.get("nextId") ?? "");
  redirect(next ? `/lessons/${next}` : `/lessons/${lessonId}`);
}

export async function toggleLessonAction(formData: FormData) {
  const lessonId = String(formData.get("lessonId") ?? "");
  const subjectId = String(formData.get("subjectId") ?? "");
  const publish = String(formData.get("publish") ?? "1") === "1";
  const user = await getCurrentUser();
  if (!user || user.role === "student") redirect("/signin");
  setLessonPublished(lessonId, publish);
  redirect(`/teacher/subjects/${subjectId}`);
}

export async function createQuizAction(formData: FormData) {
  const lessonId = String(formData.get("lessonId") ?? "");
  const subjectId = String(formData.get("subjectId") ?? "");
  const user = await getCurrentUser();
  if (!user || user.role === "student") redirect("/signin");
  ensureQuiz(lessonId);
  redirect(`/teacher/subjects/${subjectId}`);
}

export async function addQuestionAction(formData: FormData) {
  const lessonId = String(formData.get("lessonId") ?? "");
  const subjectId = String(formData.get("subjectId") ?? "");
  const user = await getCurrentUser();
  if (!user || user.role === "student") redirect("/signin");
  const prompt = String(formData.get("prompt") ?? "").trim();
  const options = [0, 1, 2, 3].map((i) => String(formData.get(`option${i}`) ?? "").trim()).filter(Boolean);
  const correct = Number(formData.get("correct") ?? 0);
  const explanation = String(formData.get("explanation") ?? "").trim() || "راجع الشرح في الدرس.";
  if (prompt && options.length >= 2) {
    const quizId = ensureQuiz(lessonId);
    addQuestion(quizId, prompt, options, Math.min(correct, options.length - 1), explanation);
  }
  redirect(`/teacher/subjects/${subjectId}`);
}
