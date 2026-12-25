import type { Metadata } from "next";
import { SettingsPage } from "@/components/pages/settings";

export const metadata: Metadata = { title: "ตั้งค่าระบบ" };

export default function Page() {
  return <SettingsPage />;
}
