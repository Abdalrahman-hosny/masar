import Link from "next/link";
import { redirect } from "next/navigation";
import { Rail } from "@/components/rail";
import { getCurrentUser } from "@/lib/auth";
import { getTeacherOverview } from "@/lib/queries";

export const instant = false;

export const metadata = { title: "لوحة المدرّس — مسار" };

export default async function TeacherPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  if (user.role === "student") redirect("/dashboard");
  const { subjects, students } = getTeacherOverview(user.id);
  const list = user.role === "admin" ? getTeacherOverview("u-teacher").subjects : subjects;

  return (
    <>
      <Rail />
      <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-forest">لوحة المدرّس</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{user.name} · {user.title}</h1>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_1.3fr]">
          <section className="rounded-2xl border rule bg-white/70 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">موادي</p>
            <ul className="mt-3 divide-y rule">
              {list.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <Link href={`/teacher/subjects/${s.id}`} className="text-sm font-bold hover:text-forest">{s.name}</Link>
                    <p className="text-xs text-ink/50">{s.grade_name}</p>
                  </div>
                  <span className="num text-xs text-ink/55">{s.units} وحدات · {s.lessons} دروس</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border rule bg-white/70 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">الطلاب</p>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b rule text-[11px] uppercase tracking-wider text-ink/45">
                  <th className="py-2 text-start font-bold">الطالب</th>
                  <th className="py-2 text-start font-bold">الصف</th>
                  <th className="py-2 text-end font-bold">دروس</th>
                  <th className="py-2 text-end font-bold">اختبارات</th>
                  <th className="py-2 text-end font-bold">متوسط</th>
                </tr>
              </thead>
              <tbody className="divide-y rule">
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 font-semibold">{s.name}</td>
                    <td className="py-2.5 text-xs text-ink/55">{s.grade_name}</td>
                    <td className="num py-2.5 text-end">{s.completed}</td>
                    <td className="num py-2.5 text-end">{s.quizzes}</td>
                    <td className="num py-2.5 text-end font-bold">{s.average ?? "—"}{s.average !== null ? "%" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[11px] text-ink/45">البيانات تجريبية، والحسابات وهمية.</p>
          </section>
        </div>
      </main>
    </>
  );
}
