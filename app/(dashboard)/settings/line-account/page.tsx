import type { Metadata } from "next";
import { LineAccountLinkPage } from "@/components/pages/line-account-link";

export const metadata: Metadata = { title: "ผูกผู้ใช้กับ LINE" };

export default function Page() {
  return <LineAccountLinkPage />;
}
