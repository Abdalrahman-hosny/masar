import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

const links = [
  { href: "/", label: "الرئيسية" },
  { href: "/grades", label: "الصفوف" },
  { href: "/dashboard", label: "لوحتي" },
  { href: "/teacher", label: "المدرّس" },
];

export async function Rail() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-30 border-b rule bg-paper/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-6 px-5 py-3 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-forest text-sm font-bold text-white">م</span>
          <span className="text-lg font-bold tracking-tight">مسار</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-3.5 py-1.5 text-sm font-semibold text-ink/70 transition hover:bg-forest-soft hover:text-forest">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <span className="hidden rounded-full border rule px-2.5 py-1 text-[11px] font-bold text-ink/50 sm:inline">
            نسخة تجريبية
          </span>
          {user ? (
            <>
              <span className="hidden text-sm font-semibold sm:inline">{user.name}</span>
              <form action="/api/signout" method="post">
                <button className="rounded-full border rule px-3 py-1.5 text-xs font-bold text-ink/70 transition hover:border-forest hover:text-forest">
                  خروج
                </button>
              </form>
            </>
          ) : (
            <Link href="/signin" className="rounded-full bg-ink px-4 py-2 text-xs font-bold text-paper transition hover:bg-forest">
              دخول
            </Link>
          )}
        </div>
      </div>

      <nav className="flex items-center gap-1 overflow-x-auto border-t rule px-5 py-2 md:hidden">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold text-ink/70">
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
