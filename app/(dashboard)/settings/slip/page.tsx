import type { Metadata } from "next";
import { SlipSettingsPage } from "@/components/pages/slip-settings";

export const metadata: Metadata = { title: "ตั้งค่าการอ่านสลิป" };

export default function Page() {
  return <SlipSettingsPage />;
}
