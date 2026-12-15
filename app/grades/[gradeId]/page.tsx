import Link from "next/link";
import { notFound } from "next/navigation";
import { Rail } from "@/components/rail";
import { getGrade, getSubjects } from "@/lib/queries";

export const instant = false;

export default async function GradePage({ params }: { params: Promise<{ gradeId: string }> }) {
  const { gradeId } = await params;
  const grade = getGrade(gradeId);
  if (!grade) notFound();
  const subjects = getSubjects(gradeId);

  return (
    <>
      <Rail />
      <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
        <Link href="/grades" className="text-sm font-bold text-forest">→ كل الصفوف</Link>
        <h1 className="mt-4 text-4xl font-bold tracking-tight">{grade.name}</h1>
        <p className="mt-2 text-sm text-ink/60">{subjects.length} مواد · {subjects.reduce((n, s) => n + s.lesson_count, 0)} درسًا</p>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => (
            <Link key={s.id} href={`/subjects/${s.id}`} className="panel-in group rounded-2xl border rule bg-white/70 p-5 transition hover:border-forest">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.accent }} />
                <h2 className="text-lg font-bold">{s.name}</h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink/65">{s.summary}</p>
              <div className="mt-4 flex items-center justify-between border-t rule pt-3 text-xs font-bold text-ink/55">
                <span className="num">{s.unit_count} وحدات · {s.lesson_count} دروس</span>
                <span className="text-forest">فتح ←</span>
              </div>
              {s.teacher_name ? <p className="mt-2 text-xs text-ink/45">{s.teacher_name}</p> : null}
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
