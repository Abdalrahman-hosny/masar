import Link from "next/link";
import { redirect } from "next/navigation";
import { Rail } from "@/components/rail";
import { getCurrentUser, getSessionId } from "@/lib/auth";
import { getGrades, getLearnerDashboard } from "@/lib/queries";

export const instant = false;

export const metadata = { title: "لوحتي — مسار" };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const sessionId = await getSessionId();
  if (user && user.role !== "student") redirect("/teacher");
  if (!sessionId) redirect("/signin");

  const learnerId = user ? user.id : `guest:${sessionId}`;
  const data = getLearnerDashboard(learnerId);
  const grades = getGrades();
  const guest = !user;

  return (
    <>
      <Rail />
      <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b rule pb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-forest">لوحة الطالب</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">{user ? `أهلًا، ${user.name}` : "جلسة زائرة"}</h1>
            <p className="mt-1 text-sm text-ink/60">
              {user ? user.title : "التقدم محفوظ لهذه الجلسة فقط. سجّل الدخول لحساب تجريبي لو أردت حفظه باسم."}
            </p>
          </div>
          <Link href="/grades" className="rounded-full border rule px-4 py-2 text-xs font-bold transition hover:border-forest hover:text-forest">تصفّح الصفوف</Link>
        </div>

        {guest ? (
          <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
            أنت في جلسة زائرة. الحسابات التجريبية: salma@masar.demo / masar1234.
          </p>
        ) : null}

        <section className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border rule bg-white/70 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">الدرس التالي</p>
            {data.nextLesson ? (
              <Link href={`/lessons/${data.nextLesson.id}`} className="group mt-2 block">
                <p className="text-2xl font-bold transition group-hover:text-forest">{data.nextLesson.title}</p>
                <p className="mt-1 text-sm text-ink/60">{data.nextLesson.subject_name} · {data.nextLesson.minutes} دقائق</p>
                <span className="mt-4 inline-block rounded-full bg-forest px-5 py-2 text-xs font-bold text-white">افتح الدرس</span>
              </Link>
            ) : (
              <p className="mt-2 text-sm text-ink/60">
                لا يوجد درس متبقٍ في موادك. <Link href="/grades" className="font-bold text-forest">أضف مادة أخرى</Link>.
              </p>
            )}
          </div>

          <div className="rounded-2xl border rule bg-white/70 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">المواد المسجّلة</p>
            {data.subjects.length ? (
              <ul className="mt-3 space-y-3">
                {data.subjects.map((s) => {
                  const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
                  return (
                    <li key={s.id}>
                      <Link href={`/subjects/${s.id}`} className="flex items-baseline justify-between gap-2 text-sm font-bold hover:text-forest">
                        <span>{s.name}</span>
                        <span className="num text-xs text-ink/55">{pct}%</span>
                      </Link>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: s.accent }} />
                      </div>
                      <p className="num mt-1 text-[11px] text-ink/45">{s.done} من {s.total} دروس · {s.grade_name}</p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ink/60">لم تسجّل في أي مادة بعد.</p>
            )}
          </div>
        </section>

        <section className="mt-8 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border rule bg-white/70 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">آخر الاختبارات</p>
            {data.attempts.length ? (
              <table className="mt-3 w-full text-sm">
                <tbody className="divide-y rule">
                  {data.attempts.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 font-semibold">{a.title}</td>
                      <td className="py-2.5 text-xs text-ink/50">{a.subject_name}</td>
                      <td className="num py-2.5 text-end font-bold">{Math.round((a.score / a.total) * 100)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-2 text-sm text-ink/60">لا اختبارات بعد. افتح درسًا فيه اختبار وابدأه.</p>
            )}
          </div>

          <div className="rounded-2xl border rule bg-white/70 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">إعلانات موادك</p>
            {data.announcements.length ? (
              <ul className="mt-3 space-y-3">
                {data.announcements.map((a) => (
                  <li key={a.id} className="border-s-2 border-forest/40 ps-3">
                    <p className="text-sm font-bold">{a.title}</p>
                    <p className="text-xs leading-relaxed text-ink/60">{a.body}</p>
                    <p className="mt-0.5 text-[11px] text-ink/40">{a.subject_name}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ink/60">لا إعلانات.</p>
            )}
          </div>
        </section>

        <section className="mt-8 rounded-2xl border rule bg-white/70 p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">كل الصفوف</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {grades.map((g) => (
              <Link key={g.id} href={`/grades/${g.id}`} className="rounded-full border rule px-3 py-1 text-xs font-semibold text-ink/70 transition hover:border-forest hover:text-forest">{g.name}</Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
