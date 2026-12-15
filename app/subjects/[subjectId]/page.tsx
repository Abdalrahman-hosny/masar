import Link from "next/link";
import { notFound } from "next/navigation";
import { Rail } from "@/components/rail";
import { enrolAction } from "@/app/actions";
import { getCurrentUser, getSessionId } from "@/lib/auth";
import { getSubject, getSubjectAnnouncements, getSubjectOutline, isEnrolled } from "@/lib/queries";

export const instant = false;

export default async function SubjectPage({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = await params;
  const subject = getSubject(subjectId);
  if (!subject) notFound();

  const user = await getCurrentUser();
  const sessionId = await getSessionId();
  const learnerId = user ? user.id : sessionId ? `guest:${sessionId}` : null;
  const outline = getSubjectOutline(subjectId, learnerId);
  const enrolled = learnerId ? isEnrolled(learnerId, subjectId) : false;
  const announcements = getSubjectAnnouncements(subjectId);
  const total = outline.reduce((n, u) => n + u.lessons.length, 0);
  const done = outline.reduce((n, u) => n + u.lessons.filter((l) => l.done).length, 0);

  return (
    <>
      <Rail />
      <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
        <Link href={`/grades/${subject.grade_id}`} className="text-sm font-bold text-forest">→ {subject.grade_name}</Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-6 border-b rule pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ background: subject.accent }} />
              <h1 className="text-4xl font-bold tracking-tight">{subject.name}</h1>
            </div>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/65">{subject.summary}</p>
            {subject.teacher_name ? (
              <p className="mt-2 text-xs text-ink/50">المدرّس: {subject.teacher_name}{subject.teacher_title ? ` — ${subject.teacher_title}` : ""}</p>
            ) : null}
          </div>

          <div className="text-end">
            <p className="num text-3xl font-bold">{done}/{total}</p>
            <p className="text-xs text-ink/50">درس مكتمل</p>
            {learnerId ? (
              enrolled ? (
                <p className="mt-2 rounded-full bg-forest-soft px-3 py-1 text-xs font-bold text-forest">أنت مسجّل في المادة</p>
              ) : (
                <form action={enrolAction} className="mt-2">
                  <input type="hidden" name="subjectId" value={subject.id} />
                  <button className="rounded-full bg-forest px-4 py-1.5 text-xs font-bold text-white transition hover:bg-ink">سجّل في المادة</button>
                </form>
              )
            ) : (
              <Link href="/signin" className="mt-2 inline-block text-xs font-bold text-forest hover:underline">سجّل للدخول ومتابعة تقدمك</Link>
            )}
          </div>
        </div>

        {announcements.length ? (
          <div className="mt-6 rounded-2xl border rule bg-forest-soft/60 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-forest">إعلان</p>
            <p className="mt-1 text-sm font-semibold">{announcements[0].title}</p>
            <p className="mt-1 text-sm text-ink/65">{announcements[0].body}</p>
          </div>
        ) : null}

        <div className="mt-9 space-y-10">
          {outline.map((unit, ui) => (
            <section key={unit.id}>
              <div className="flex items-baseline gap-3 border-b rule pb-2">
                <span className="num text-xs font-bold text-forest">{String(ui + 1).padStart(2, "0")}</span>
                <h2 className="text-xl font-bold">{unit.title}</h2>
                <span className="num ms-auto text-xs text-ink/45">{unit.lessons.filter((l) => l.done).length}/{unit.lessons.length}</span>
              </div>
              <ol className="divide-y rule">
                {unit.lessons.map((lesson, li) => (
                  <li key={lesson.id}>
                    <Link href={`/lessons/${lesson.id}`} className="group flex items-center gap-4 py-4">
                      <span className={`num grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-bold ${lesson.done ? "border-forest bg-forest text-white" : "rule text-ink/50"}`}>
                        {lesson.done ? "✓" : String(li + 1)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold transition group-hover:text-forest">{lesson.title}</span>
                        <span className="mt-0.5 block truncate text-xs text-ink/55">{lesson.summary}</span>
                      </span>
                      <span className="num hidden text-xs text-ink/45 sm:block">{lesson.minutes} د</span>
                      {lesson.has_quiz ? <span className="rounded-full border rule px-2 py-0.5 text-[10px] font-bold text-ink/55">اختبار</span> : null}
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
