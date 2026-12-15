import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "مسار — منصة تعليمية للمرحلتين الإعدادية والثانوية",
  description:
    "منصة مسار: مقررات وشرح واختبارات قصيرة ولوحة متابعة للطالب والمدرّس. نسخة تجريبية ببيانات وهمية.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={plex.variable}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
