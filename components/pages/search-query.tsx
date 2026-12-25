"use client";
import { useSearchParams } from "next/navigation";

/** Passes ?q= to a page without making the route render on the server per request. */
export function SearchQuery({ page: Page }: { page: React.ComponentType<{ initialQuery?: string }> }) {
  const q = useSearchParams().get("q") ?? undefined;
  return <Page key={q} initialQuery={q} />;
}
