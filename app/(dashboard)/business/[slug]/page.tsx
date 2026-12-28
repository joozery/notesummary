import { notFound } from "next/navigation";
import { BusinessPage } from "@/components/pages/business";

const modules: Record<string, string> = { "tire-shop": "ร้านยาง", "car-pawn": "จำนำรถ", condo: "คอนโด", "dress-rental": "ร้านเช่าชุด", lottery: "หวย" };

export const generateStaticParams = () => Object.keys(modules).map((slug) => ({ slug }));

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const business = modules[(await params).slug];
  if (!business) notFound();
  return <BusinessPage key={business} business={business} title={business} />;
}
