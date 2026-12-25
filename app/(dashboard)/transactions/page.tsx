"use client";
import { Suspense } from "react";
import { SearchQuery } from "@/components/pages/search-query";
import { TransactionsPage } from "@/components/pages/transactions";

export default function Page() {
  return (
    <Suspense>
      <SearchQuery page={TransactionsPage} />
    </Suspense>
  );
}
