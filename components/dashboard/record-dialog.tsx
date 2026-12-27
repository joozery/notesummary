"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { inputStyles, Select, type Option } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/overlays";

export type Input = { name: string; label: string; type?: "text" | "number" | "date" | "time" | "email" | "tel" | "password"; options?: readonly Option[]; value?: string | (() => string); required?: boolean; min?: number; step?: string };

/** A button that opens a form dialog. Used by every "add" action. */
export function RecordDialog({ trigger, title, description, inputs, onSubmit, renderTrigger }: {
  renderTrigger?: (open: () => void) => React.ReactNode;
  trigger: string; title: string; description: string; inputs: Input[]; onSubmit: (values: Record<string, string>) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {renderTrigger ? renderTrigger(() => setOpen(true)) : <Button size="md" onClick={() => setOpen(true)}><Plus size={16} />{trigger}</Button>}
      <Dialog open={open} onOpenChange={setOpen} title={title} description={description}>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); onSubmit(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>); setOpen(false); }}>
          {inputs.map((i) => {
            const initial = typeof i.value === "function" ? i.value() : i.value;
            return (
              <div key={i.name} className="block text-xs">
                {/* A wrapping <label> would reopen the dropdown after a pick, so it only wraps text inputs. */}
                <label htmlFor={i.options ? undefined : `field-${i.name}`}>{i.label}</label>
                {i.options ? (
                  <Select name={i.name} label={i.label} options={i.options} defaultValue={initial ?? [i.options[0]].flat()[0]} className="mt-1.5 h-10 w-full text-[13px]" />
                ) : (
                  <input id={`field-${i.name}`} name={i.name} type={i.type ?? "text"} defaultValue={initial} required={i.required ?? true} min={i.min} step={i.step} className={`${inputStyles} mt-1.5`} />
                )}
              </div>
            );
          })}
          <Button type="submit" size="md" className="mt-2 w-full sm:col-span-2">บันทึก</Button>
        </form>
      </Dialog>
    </>
  );
}
