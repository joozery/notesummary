import type { Metadata } from "next";
import { ReportsPage } from "@/components/pages/reports";

export const metadata: Metadata = { title: "รายงานสรุป" };

export default function Page() {
  return <ReportsPage />;
}
