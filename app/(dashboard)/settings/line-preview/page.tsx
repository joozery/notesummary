import type { Metadata } from "next";
import { LineReplyPreviewPage } from "@/components/pages/line-reply-preview";

export const metadata: Metadata = { title: "ตัวอย่างข้อความตอบกลับ LINE" };

export default function Page() {
  return <LineReplyPreviewPage />;
}
