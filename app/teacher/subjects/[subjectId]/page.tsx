import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Rail } from "@/components/rail";
import { addQuestionAction, createQuizAction, toggleLessonAction } from "@/app/actions";
import { getCurrentUser } from "@/lib/auth";
import { getSubject, getSubjectAdminOutline, subjectBelongsToTeacher } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "إدارة المادة — مسار" };

export default async function TeacherSubjectPage({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  if (user.role === "student") redirect("/dashboard");
  if (!subjectBelongsToTeacher(subjectId, user.id, user.role)) notFound();
  const subject = getSubject(subjectId);
  if (!subject) notFound();
  const units = getSubjectAdminOutline(subjectId);

  return (
    <>
      <Rail />
      <main className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8">
        <Link href="/teacher" className="text-sm font-bold text-forest">→ لوحة المدرّس</Link>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">إدارة {subject.name} — {subject.grade_name}</h1>
        <p className="mt-2 text-sm text-ink/60">نشر الدروس أو إخفاؤها، وإضافة أسئلة للاختبارات. التغييرات تُحفظ في قاعدة البيانات فورًا.</p>

        <div className="mt-8 space-y-8">
          {units.map((u) => (
            <section key={u.id}>
              <h2 className="border-b rule pb-2 text-lg font-bold">{u.title}</h2>
              <ul className="divide-y rule">
                {u.lessons.map((l) => (
                  <li key={l.id} className="py-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${l.published ? "bg-forest-soft text-forest" : "bg-ink/10 text-ink/50"}`}>
                        {l.published ? "منشور" : "مخفي"}
                      </span>
                      <Link href={`/lessons/${l.id}`} className="text-sm font-bold hover:text-forest">{l.title}</Link>
                      <span className="num text-xs text-ink/45">{l.minutes} د · {l.questions} أسئلة</span>
                      <form action={toggleLessonAction} className="ms-auto">
                        <input type="hidden" name="lessonId" value={l.id} />
                        <input type="hidden" name="subjectId" value={subject.id} />
                        <input type="hidden" name="publish" value={l.published ? "0" : "1"} />
                        <button className="rounded-full border rule px-3 py-1 text-xs font-bold transition hover:border-forest hover:text-forest">
                          {l.published ? "إخفاء" : "نشر"}
                        </button>
                      </form>
                    </div>

                    {!l.has_quiz ? (
                      <form action={createQuizAction} className="mt-2">
                        <input type="hidden" name="lessonId" value={l.id} />
                        <input type="hidden" name="subjectId" value={subject.id} />
                        <button className="text-xs font-bold text-forest hover:underline">+ أنشئ اختبارًا لهذا الدرس</button>
                      </form>
                    ) : (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs font-bold text-forest">+ أضف سؤالًا للاختبار</summary>
                        <form action={addQuestionAction} className="mt-3 grid gap-2 rounded-xl border rule bg-white/70 p-3">
                          <input type="hidden" name="lessonId" value={l.id} />
                          <input type="hidden" name="subjectId" value={subject.id} />
                          <input name="prompt" required placeholder="نص السؤال" className="rounded-lg border rule px-3 py-2 text-sm outline-none focus:border-forest" />
                          <div className="grid gap-2 sm:grid-cols-2">
                            {[0, 1, 2, 3].map((i) => (
                              <input key={i} name={`option${i}`} required={i < 2} placeholder={`الخيار ${i + 1}${i < 2 ? "" : " (اختياري)"}`} className="rounded-lg border rule px-3 py-2 text-sm outline-none focus:border-forest" />
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="text-xs font-bold text-ink/60" htmlFor={`correct-${l.id}`}>الإجابة الصحيحة</label>
                            <select id={`correct-${l.id}`} name="correct" className="rounded-lg border rule px-2 py-1.5 text-sm">
                              {[0, 1, 2, 3].map((i) => <option key={i} value={i}>الخيار {i + 1}</option>)}
                            </select>
                            <input name="explanation" placeholder="شرح الإجابة" className="min-w-40 flex-1 rounded-lg border rule px-3 py-1.5 text-sm outline-none focus:border-forest" />
                            <button className="rounded-full bg-forest px-4 py-1.5 text-xs font-bold text-white">أضف</button>
                          </div>
                        </form>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
