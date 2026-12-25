"use client";
import { Suspense } from "react";
import { SearchQuery } from "@/components/pages/search-query";
import { LoansPage } from "@/components/pages/loans";

export default function Page() {
  return (
    <Suspense>
      <SearchQuery page={LoansPage} />
    </Suspense>
  );
}
