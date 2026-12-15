"use client";

import { useState } from "react";
import Link from "next/link";

type Question = { id: string; prompt: string; options: string[] };
type Result = { score: number; total: number; review: { question_id: string; chosen: number; correct_index: number; correct: boolean; explanation: string }[] };

export function QuizRunner({ quizId, title, questions, passScore, lessonId }: { quizId: string; title: string; questions: Question[]; passScore: number; lessonId: string }) {
  const [answers, setAnswers] = useState<number[]>(Array(questions.length).fill(-1));
  const [result, setResult] = useState<Result | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allAnswered = answers.every((a) => a >= 0);

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/quiz/${quizId}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      if (!res.ok) throw new Error("request failed");
      setResult((await res.json()) as Result);
    } catch {
      setError("تعذّر إرسال الإجابات. جرّب مرة أخرى.");
    } finally {
      setPending(false);
    }
  }

  if (result) {
    const percent = Math.round((result.score / result.total) * 100);
    const passed = percent >= passScore;
    return (
      <div className="panel-in">
        <div className={`rounded-2xl border p-6 ${passed ? "border-forest bg-forest-soft" : "border-amber-300 bg-amber-50"}`}>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink/50">النتيجة</p>
          <p className="num mt-2 text-5xl font-bold">{percent}%</p>
          <p className="mt-1 text-sm font-semibold">{result.score} من {result.total} إجابة صحيحة — {passed ? "ناجح" : "يحتاج مراجعة"}</p>
        </div>

        <ol className="mt-6 space-y-3">
          {questions.map((q, i) => {
            const r = result.review[i];
            return (
              <li key={q.id} className="rounded-2xl border rule bg-white/70 p-4">
                <p className="text-sm font-bold">{i + 1}. {q.prompt}</p>
                <p className={`mt-1 text-xs font-semibold ${r?.correct ? "text-forest" : "text-red-700"}`}>
                  {r?.correct ? "إجابتك صحيحة" : `الإجابة الصحيحة: ${q.options[r?.correct_index ?? 0]}`}
                </p>
                {!r?.correct && r?.chosen >= 0 ? <p className="mt-0.5 text-xs text-ink/55">اخترت: {q.options[r.chosen]}</p> : null}
                {r?.explanation ? <p className="mt-1 text-xs leading-relaxed text-ink/60">{r.explanation}</p> : null}
              </li>
            );
          })}
        </ol>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/lessons/${lessonId}`} className="rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white">رجوع للدرس</Link>
          <Link href="/dashboard" className="rounded-full border rule px-5 py-2.5 text-sm font-bold">لوحتي</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <ol className="space-y-5">
        {questions.map((q, qi) => (
          <li key={q.id} className="panel-in rounded-2xl border rule bg-white/70 p-5">
            <p className="text-sm font-bold">{qi + 1}. {q.prompt}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {q.options.map((opt, oi) => {
                const selected = answers[qi] === oi;
                return (
                  <button
                    key={oi}
                    type="button"
                    onClick={() => setAnswers((prev) => prev.map((v, i) => (i === qi ? oi : v)))}
                    aria-pressed={selected}
                    className={`rounded-xl border px-3.5 py-2.5 text-start text-sm font-semibold transition ${selected ? "border-forest bg-forest text-white" : "rule hover:border-forest/60"}`}
                  >
                    <span className="num me-2 text-xs opacity-60">{["أ", "ب", "ج", "د"][oi]}</span>
                    {opt}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>

      {error ? <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p> : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button onClick={submit} disabled={!allAnswered || pending} className="rounded-full bg-forest px-6 py-3 text-sm font-bold text-white transition hover:bg-ink disabled:opacity-50">
          {pending ? "جارٍ التصحيح…" : "أرسل الإجابات"}
        </button>
        <span className="num text-xs text-ink/50">{answers.filter((a) => a >= 0).length}/{questions.length} تمت الإجابة</span>
        <span className="text-xs text-ink/40">الاختبار: {title}</span>
      </div>
    </div>
  );
}
