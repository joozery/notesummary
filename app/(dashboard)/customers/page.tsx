"use client";
import { Suspense } from "react";
import { SearchQuery } from "@/components/pages/search-query";
import { CustomersPage } from "@/components/pages/customers";

export default function Page() {
  return (
    <Suspense>
      <SearchQuery page={CustomersPage} />
    </Suspense>
  );
}
