import Link from "next/link";
import { Rail } from "@/components/rail";
import { getGrades, platformStats } from "@/lib/queries";

export const instant = false;

export default function Landing() {
  const stats = platformStats();
  const grades = getGrades();

  return (
    <>
      <Rail />
      <main>
        <section className="mx-auto grid w-full max-w-7xl gap-10 px-5 pb-14 pt-12 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-forest">منصة تعليمية · إعدادي وثانوي</p>
            <h1 className="mt-5 text-4xl font-bold leading-[1.3] tracking-tight sm:text-6xl">
              المقرر كامل،
              <br />
              والمتابعة في لوحة واحدة.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/70">
              مسار منصة للمرحلتين الإعدادية والثانوية: شرح مرتب في وحدات ودروس، اختبار قصير بعد كل درس، ولوحة للطالب
              والمدرّس تعرض التقدم والدرجات.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/grades" className="rounded-full bg-forest px-6 py-3 text-sm font-bold text-white transition hover:bg-ink">
                ابدأ من الصفوف
              </Link>
              <Link href="/signin" className="rounded-full border rule px-6 py-3 text-sm font-bold transition hover:border-forest hover:text-forest">
                دخول تجريبي
              </Link>
            </div>
            <p className="mt-4 text-xs text-ink/50">
              نسخة تجريبية: الحسابات والبيانات وهمية، وكل ما تكتبه يبقى في قاعدة بيانات محلية منفصلة.
            </p>
          </div>

          <div className="panel-in rounded-2xl border rule bg-white/70 p-5">
            <div className="flex items-baseline justify-between border-b rule pb-3">
              <p className="text-sm font-bold">المنصة في أرقام</p>
              <p className="text-[11px] text-ink/50">محتوى تجريبي جاهز</p>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
              {([["الصفوف", stats.grades], ["المواد", stats.subjects], ["الدروس", stats.lessons], ["الاختبارات", stats.quizzes]] as const).map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-ink/50">{label}</dt>
                  <dd className="num mt-1 text-3xl font-bold">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 border-t rule pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink/50">الصفوف المتاحة</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {grades.map((g) => (
                  <Link key={g.id} href={`/grades/${g.id}`} className="rounded-full border rule px-2.5 py-1 text-xs font-semibold text-ink/70 transition hover:border-forest hover:text-forest">
                    {g.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-y rule bg-white/50">
          <div className="mx-auto grid w-full max-w-7xl gap-8 px-5 py-12 sm:px-8 md:grid-cols-3">
            {[
              { t: "محتوى مرتب", d: "كل مادة مقسمة لوحدات ودروس، وكل درس يبدأ بفكرة ثم مثال محلول ثم تدريب.", n: "01" },
              { t: "اختبار بعد الدرس", d: "ثلاثة أسئلة قصيرة تُصحَّح على السيرفر، وترجع لك الإجابات الصحيحة مع الشرح.", n: "02" },
              { t: "لوحة متابعة", d: "الطالب يشوف نسبة إتمامه لكل مادة والدرس التالي، والمدرّس يشوف الصف والدرجات.", n: "03" },
            ].map((f) => (
              <div key={f.n} className="panel-in">
                <span className="num text-xs font-bold text-forest">{f.n}</span>
                <h2 className="mt-2 text-xl font-bold">{f.t}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink/65">{f.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b rule pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-forest">كيف يعمل</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">من اختيار الصف إلى الدرجة</h2>
            </div>
            <Link href="/grades" className="text-sm font-bold text-forest hover:underline">كل الصفوف ←</Link>
          </div>
          <ol className="mt-8 grid gap-6 md:grid-cols-4">
            {["تختار الصف ثم المادة.", "تفتح الدرس وتقرأ الشرح والمثال.", "تحل الاختبار القصير ويُصحَّح فورًا.", "تتابع نسبتك والدرس التالي من لوحتك."].map((step, i) => (
              <li key={step} className="border-t-2 border-forest/20 pt-3">
                <span className="num text-xs font-bold text-forest">{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-1 text-sm font-semibold leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t rule">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-ink/55 sm:px-8">
          <p>مسار — مشروع بورتفوليو تجريبي. لا بيانات طلاب حقيقية ولا مدفوعات.</p>
          <p>Next.js · SQLite · TypeScript</p>
        </div>
      </footer>
    </>
  );
}
