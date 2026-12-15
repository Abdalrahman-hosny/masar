import Link from "next/link";
import { notFound } from "next/navigation";
import { Rail } from "@/components/rail";
import { completeLessonAction } from "@/app/actions";
import { getCurrentUser, getSessionId } from "@/lib/auth";
import { getLesson, getQuizForLesson, getSiblingLessons, isLessonDone } from "@/lib/queries";

export const instant = false;

export default async function LessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const lesson = getLesson(lessonId);
  if (!lesson) notFound();
  const quiz = getQuizForLesson(lessonId);
  const { prev, next } = getSiblingLessons(lessonId);
  const user = await getCurrentUser();
  const sessionId = await getSessionId();
  const learnerId = user ? user.id : sessionId ? `guest:${sessionId}` : null;
  const done = learnerId ? isLessonDone(learnerId, lessonId) : false;

  const blocks = lesson.body.split("\n").filter((l) => l.trim().length > 0);

  return (
    <>
      <Rail />
      <main className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_260px]">
        <article>
          <Link href={`/subjects/${lesson.subject_id}`} className="text-sm font-bold text-forest">→ {lesson.subject_name}</Link>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.2em] text-ink/45">{lesson.grade_name} · {lesson.unit_title}</p>
          <h1 className="mt-2 text-3xl font-bold leading-snug tracking-tight sm:text-4xl">{lesson.title}</h1>
          <p className="mt-2 text-sm text-ink/55">{lesson.minutes} دقائق قراءة</p>

          <div className="prose-masar mt-7 border-t rule pt-6">
            {blocks.map((line, i) => {
              if (line.startsWith("## ")) return <h2 key={i}>{line.slice(3)}</h2>;
              if (line.startsWith("### ")) return <h3 key={i}>{line.slice(4)}</h3>;
              return <p key={i}>{line}</p>;
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t rule pt-6">
            <form action={completeLessonAction}>
              <input type="hidden" name="lessonId" value={lesson.id} />
              <input type="hidden" name="nextId" value={next?.id ?? ""} />
              <button className="rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white transition hover:bg-ink">
                {done ? "مكتمل — انتقل للتالي" : "أنهيت الدرس"}
              </button>
            </form>
            {quiz ? (
              <Link href={`/lessons/${lesson.id}/quiz`} className="rounded-full border rule px-5 py-2.5 text-sm font-bold transition hover:border-forest hover:text-forest">
                ابدأ الاختبار ({quiz.questions.length} أسئلة)
              </Link>
            ) : null}
            {done ? <span className="rounded-full bg-forest-soft px-3 py-1 text-xs font-bold text-forest">تم تسجيل الإتمام</span> : null}
          </div>
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border rule bg-white/70 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">في هذه المادة</p>
            <div className="mt-3 space-y-2 text-sm">
              {prev ? <Link href={`/lessons/${prev.id}`} className="block font-semibold text-ink/70 hover:text-forest">→ {prev.title}</Link> : <p className="text-ink/35">لا يوجد درس سابق</p>}
              {next ? <Link href={`/lessons/${next.id}`} className="block font-semibold text-ink/70 hover:text-forest">← {next.title}</Link> : <p className="text-ink/35">آخر درس في المادة</p>}
            </div>
          </div>
          <div className="rounded-2xl border rule bg-white/70 p-4 text-xs leading-relaxed text-ink/55">
            محتوى تجريبي لأغراض العرض. لا يُستخدم في تدريس حقيقي ولا يحتوي بيانات طلاب.
          </div>
        </aside>
      </main>
    </>
  );
}
