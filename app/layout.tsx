import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "./components/app-shell";
import { FinanceProvider } from "./lib/finance-data";
export const metadata: Metadata = { title: "MoneyFlow — Finance Dashboard", description: "Loan and collection management" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body>
        <FinanceProvider><AppShell>{children}</AppShell></FinanceProvider>
      </body>
    </html>
  );
}
