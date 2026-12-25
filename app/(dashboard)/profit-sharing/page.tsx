import type { Metadata } from "next";
import { ModulePage } from "@/components/pages/module";

export const metadata: Metadata = { title: "ส่วนแบ่งผู้ร่วมงาน" };

export default function Page() {
  return <ModulePage module="profit-sharing" title="ส่วนแบ่งผู้ร่วมงาน" />;
}
