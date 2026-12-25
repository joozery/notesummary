import type { Metadata } from "next";
import { AccountsPage } from "@/components/pages/accounts";

export const metadata: Metadata = { title: "บัญชีเงินสด / ธนาคาร" };

export default function Page() {
  return <AccountsPage />;
}
