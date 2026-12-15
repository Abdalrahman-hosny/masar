"use client";

import Link from "next/link";
import { useActionState } from "react";
import { guestAction, signInAction } from "@/app/actions";

const accounts = [
  { role: "طالب", email: "salma@masar.demo", note: "الثاني الثانوي" },
  { role: "مدرّس", email: "hassan@masar.demo", note: "رياضيات وفيزياء" },
  { role: "إدارة", email: "admin@masar.demo", note: "كل المواد" },
];

export default function SignInPage() {
  const [state, formAction, pending] = useActionState(signInAction, null);

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-5xl items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-2">
      <div>
        <Link href="/" className="text-sm font-bold text-forest">→ رجوع للرئيسية</Link>
        <h1 className="mt-6 text-4xl font-bold tracking-tight">دخول تجريبي</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink/65">
          كل الحسابات هنا وهمية وكلمة المرور واحدة: <span className="font-bold text-ink">masar1234</span>. لا يوجد تسجيل
          حساب جديد، فلا يمكن لأي طالب حقيقي أن يدخل بياناته.
        </p>
        <div className="mt-6 divide-y rule border-y rule">
          {accounts.map((a) => (
            <div key={a.email} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span className="font-bold">{a.role}</span>
              <span className="num text-ink/60">{a.email}</span>
              <span className="text-xs text-ink/45">{a.note}</span>
            </div>
          ))}
        </div>
        <form action={guestAction} className="mt-6">
          <button className="w-full rounded-full border rule px-5 py-3 text-sm font-bold transition hover:border-forest hover:text-forest">
            تجربة كزائر بدون حساب
          </button>
          <p className="mt-2 text-xs text-ink/50">الجلسة الزائرة معزولة: تقدمك محفوظ باسم جلستك وحدها ولا يظهر لحساب آخر.</p>
        </form>
      </div>

      <form action={formAction} className="rounded-2xl border rule bg-white/70 p-6">
        <h2 className="text-lg font-bold">تسجيل الدخول</h2>
        <label className="mt-5 block text-xs font-bold uppercase tracking-wider text-ink/50" htmlFor="email">البريد</label>
        <input id="email" name="email" type="email" required defaultValue="salma@masar.demo" className="mt-1.5 w-full rounded-xl border rule bg-white px-4 py-2.5 text-sm outline-none focus:border-forest" />
        <label className="mt-4 block text-xs font-bold uppercase tracking-wider text-ink/50" htmlFor="password">كلمة المرور</label>
        <input id="password" name="password" type="password" required defaultValue="masar1234" className="mt-1.5 w-full rounded-xl border rule bg-white px-4 py-2.5 text-sm outline-none focus:border-forest" />
        {state?.error ? <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{state.error}</p> : null}
        <button disabled={pending} className="mt-5 w-full rounded-full bg-forest px-5 py-3 text-sm font-bold text-white transition hover:bg-ink disabled:opacity-60">
          {pending ? "جارٍ الدخول…" : "دخول"}
        </button>
      </form>
    </main>
  );
}
