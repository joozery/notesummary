import type { Metadata } from "next";
import { CollectionsPage } from "@/components/pages/collections";

export const metadata: Metadata = { title: "แจ้งเตือนและเก็บเงิน" };

export default function Page() {
  return <CollectionsPage />;
}
