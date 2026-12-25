"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/states";

export const CashflowChart = dynamic(() => import("./cashflow-chart").then((m) => m.CashflowChart), {
  ssr: false,
  loading: () => <Skeleton className="h-[480px]" />,
});
