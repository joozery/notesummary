import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({ subsets: ["thai", "latin"], variable: "--font-sans" });

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export const metadata: Metadata = {
  appleWebApp: { capable: true, title: "MoneyFlow", statusBarStyle: "default" },
  title: { default: "MoneyFlow — แดชบอร์ดการเงิน", template: "%s — MoneyFlow" },
  description: "จัดการรายรับรายจ่าย เงินกู้ และการเก็บเงิน",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" className={notoSansThai.variable}>
      <body>{children}</body>
    </html>
  );
}
