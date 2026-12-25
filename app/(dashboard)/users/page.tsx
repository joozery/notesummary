import type { Metadata } from "next";
import { UsersPage } from "@/components/pages/users";

export const metadata: Metadata = { title: "จัดการผู้ใช้งาน" };

export default function Page() {
  return <UsersPage />;
}
