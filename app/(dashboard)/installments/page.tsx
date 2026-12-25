import type { Metadata } from "next";
import { InstallmentsPage } from "@/components/pages/installments";

export const metadata: Metadata = { title: "บัญชีรายงวด" };

export default function Page() {
  return <InstallmentsPage />;
}
