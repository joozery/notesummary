"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api-client";
import { type SessionUser } from "@/lib/auth";
import { isoDate, type FinanceData, type Loan, type Transaction } from "@/lib/finance";
import { Button } from "@/components/ui/button";

type Key = keyof FinanceData;
type Loaded = FinanceData & { user: SessionUser };

type Store = FinanceData & {
  user: SessionUser;
  add: <K extends Key>(key: K, item: Omit<FinanceData[K][number], "id">) => void;
  remove: (key: Key, ids: string[]) => void;
  recordPayment: (loanId: string) => void;
  receiveSchedule: (scheduleId: string) => void;
};

const DataContext = createContext<Store | null>(null);

/** Server data from MongoDB. Every change is written first, then the data is reloaded. */
export function DataProvider({ children, fallback }: { children: React.ReactNode; fallback: React.ReactNode }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState("");

  const loadedAt = useRef(0);
  const load = useCallback(async () => {
    try {
      setData(await api<Loaded>("/api/data"));
      loadedAt.current = Date.now();
      setError("");
    } catch (cause) {
      setError((cause as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
    // Pick up changes from another device on return, at most once a minute.
    const onVisible = () => document.visibilityState === "visible" && Date.now() - loadedAt.current > 60_000 && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  const actions = useMemo(() => {
    const change = (apply: (current: Loaded) => Partial<Loaded>) => setData((current) => current && { ...current, ...apply(current) });
    const without = (current: Loaded, key: Key, ids: string[]) => ({ [key]: (current[key] as { id: string }[]).filter((row) => !ids.includes(row.id)) });
    /** Runs a write; on failure, shows why and reloads so the screen matches the database. */
    const write = async (work: () => Promise<void>) => {
      try {
        await work();
      } catch (cause) {
        await load();
        setError((cause as Error).message);
      }
    };
    return {
      add: (key: Key, item: unknown) => void write(async () => {
        const saved = await api<{ id: string }>(`/api/data/${key}`, "POST", item);
        change((d) => ({ [key]: [saved, ...d[key]] }));
      }),
      remove: (key: Key, ids: string[]) => void write(async () => {
        change((d) => without(d, key, ids)); // Shown immediately; undone by the reload if the server refuses.
        await api(`/api/data/${key}`, "DELETE", { ids });
      }),
      recordPayment: (id: string) => void write(async () => {
        const result = await api<{ loan: Loan; transaction: Transaction }>(`/api/loans/${encodeURIComponent(id)}/payment`, "POST", { date: isoDate() });
        change((d) => ({ loans: d.loans.map((l) => (l.id === id ? result.loan : l)), transactions: [result.transaction, ...d.transactions] }));
      }),
      receiveSchedule: (id: string) => void write(async () => {
        const result = await api<{ transaction: Transaction }>(`/api/schedules/${encodeURIComponent(id)}/receive`, "POST", { date: isoDate() });
        change((d) => ({ schedules: d.schedules.filter((x) => x.id !== id), transactions: [result.transaction, ...d.transactions] }));
      }),
    };
  }, [load]);

  const store = useMemo(() => data && ({ ...data, ...actions } as Store), [data, actions]);

  if (!store) {
    if (!error) return <>{fallback}</>;
    return (
      <div role="alert" className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="section-title">โหลดข้อมูลไม่สำเร็จ</p>
        <p className="text-muted">{error}</p>
        <Button size="md" onClick={load}>ลองอีกครั้ง</Button>
      </div>
    );
  }

  return (
    <DataContext.Provider value={store}>
      {children}
      {error && (
        <div role="alert" className="fixed inset-x-4 bottom-24 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-foreground py-2 pl-4 pr-2 text-white md:bottom-6">
          <span className="flex-1">{error}</span>
          <button type="button" aria-label="ปิดข้อความ" onClick={() => setError("")} className="flex size-10 items-center justify-center"><X size={16} /></button>
        </div>
      )}
    </DataContext.Provider>
  );
}

export function useData() {
  const store = useContext(DataContext);
  if (!store) throw new Error("useData must be used inside DataProvider");
  return store;
}
