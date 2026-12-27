import type { Metadata } from "next";
import { LineSettingsPage } from "@/components/pages/line-settings";

export const metadata: Metadata = { title: "ตั้งค่า LINE" };

export default function Page() {
  return <LineSettingsPage />;
}
