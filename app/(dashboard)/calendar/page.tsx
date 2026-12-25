import type { Metadata } from "next";
import { CalendarPage } from "@/components/pages/calendar";

export const metadata: Metadata = { title: "ปฏิทินการเงิน" };

export default function Page() {
  return <CalendarPage />;
}
