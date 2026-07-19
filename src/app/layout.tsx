import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "سامانه جامع تضمین کیفیت | بسپارفوم غرب",
  description: "سامانه یکپارچه مدیریت کیفیت، HSE، ریسک و تجربه مشتری — شرکت دانش‌بنیان بسپارفوم غرب",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/images/logo.png" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css"
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
