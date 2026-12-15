import Link from "next/link";
import { Rail } from "@/components/rail";
import { getGrades, getSubjects } from "@/lib/queries";

export const instant = false;

export const metadata = { title: "الصفوف — مسار" };

export default function GradesPage() {
  const grades = getGrades();
  const subjects = getSubjects();

  return (
    <>
      <Rail />
      <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-forest">الصفوف</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight">اختر صفك</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/65">
          ستة صفوف من الأول الإعدادي إلى الثالث الثانوي، وكل صف فيه مواده ومقرراته.
        </p>

        <div className="mt-10 divide-y rule border-y rule">
          {grades.map((g) => {
            const list = subjects.filter((s) => s.grade_id === g.id);
            return (
              <Link key={g.id} href={`/grades/${g.id}`} className="group grid gap-3 py-6 transition hover:bg-white/60 sm:grid-cols-[180px_1fr_auto] sm:items-center">
                <div>
                  <h2 className="text-xl font-bold transition group-hover:text-forest">{g.name}</h2>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">
                    {g.stage === "prep" ? "المرحلة الإعدادية" : "المرحلة الثانوية"}
                  </p>
                </div>
                <p className="text-sm text-ink/60">
                  {list.map((s) => s.name).join(" · ")}
                </p>
                <span className="text-sm font-bold text-forest">{list.length} مواد ←</span>
              </Link>
            );
          })}
        </div>
      </main>
    </>
  );
}
