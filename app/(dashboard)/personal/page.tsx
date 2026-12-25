import type { Metadata } from "next";
import { BusinessPage } from "@/components/pages/business";

export const metadata: Metadata = { title: "เงินเดือนและบัญชีส่วนตัว" };

export default function Page() {
  return <BusinessPage business="ส่วนตัว" title="เงินเดือนและส่วนตัว" />;
}
