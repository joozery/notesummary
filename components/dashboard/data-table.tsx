"use client";
import { useMemo, useState } from "react";
import { flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type ColumnDef, type RowSelectionState, type SortingState } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, Eye, MoreHorizontal, Search, Trash2 } from "lucide-react";
import { downloadCsv } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox, Select } from "@/components/ui/controls";
import { ConfirmDialog, Dialog, Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "@/components/ui/overlays";
import { EmptyState } from "@/components/ui/states";

export type Field<T> = {
  key: string;
  header: string;
  /** Plain value used for sorting, searching and CSV export. */
  value: (row: T) => string | number;
  cell?: (row: T) => React.ReactNode;
};

export function DataTable<T extends { id: string }>({ title, rows, fields, filter, actions, onDelete, filename, initialQuery = "", mobile }: {
  title: string;
  rows: T[];
  fields: Field<T>[];
  filter?: { label: string; all: string; options: string[]; value: (row: T) => string };
  actions?: { label: string; icon: React.ReactNode; onSelect: (row: T) => void; disabled?: (row: T) => boolean }[];
  onDelete: (ids: string[]) => void;
  filename: string;
  initialQuery?: string;
  /** Row layout for phones; defaults to the first field as the heading. */
  mobile?: (row: T) => React.ReactNode;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [choice, setChoice] = useState(filter?.all ?? "");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [pageIndex, setPageIndex] = useState(0);
  const [viewing, setViewing] = useState<T | null>(null);
  const [deleting, setDeleting] = useState<string[]>([]);

  const data = useMemo(() => (!filter || choice === filter.all ? rows : rows.filter((r) => filter.value(r) === choice)), [rows, filter, choice]);

  const rowMenu = (row: T) => (
    <Dropdown>
      <DropdownTrigger asChild><Button variant="ghost" size="icon" className="size-10 md:size-8" aria-label={`จัดการ ${row.id}`}><MoreHorizontal size={16} /></Button></DropdownTrigger>
      <DropdownContent>
        <DropdownItem onSelect={() => setViewing(row)}><Eye size={15} />ดูรายละเอียด</DropdownItem>
        {actions?.map((a) => <DropdownItem key={a.label} disabled={a.disabled?.(row)} onSelect={() => a.onSelect(row)}>{a.icon}{a.label}</DropdownItem>)}
        <DropdownItem onSelect={() => setDeleting([row.id])}><Trash2 size={15} />ลบ</DropdownItem>
      </DropdownContent>
    </Dropdown>
  );

  // Phones have no column headers, so sorting is offered as a list.
  const sortOptions = fields.flatMap((f) => [{ label: `${f.header} ↑`, id: f.key, desc: false }, { label: `${f.header} ↓`, id: f.key, desc: true }]);
  const sortLabel = sortOptions.find((o) => o.id === sorting[0]?.id && o.desc === sorting[0]?.desc)?.label ?? "เรียงตามเดิม";

  const columns: ColumnDef<T>[] = [
    {
      id: "select",
      enableSorting: false,
      header: ({ table }) => <Checkbox aria-label="เลือกทั้งหน้า" checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? "indeterminate" : false} onCheckedChange={(v) => table.toggleAllPageRowsSelected(v === true)} />,
      cell: ({ row }) => <Checkbox aria-label={`เลือก ${row.original.id}`} checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(v === true)} />,
    },
    ...fields.map<ColumnDef<T>>((f) => ({ id: f.key, header: f.header, accessorFn: f.value, cell: ({ row }) => f.cell?.(row.original) ?? f.value(row.original) })),
    {
      id: "actions",
      enableSorting: false,
      header: () => <span className="sr-only">จัดการ</span>,
      cell: ({ row }) => rowMenu(row.original),
    },
  ];

  const table = useReactTable({
    data,
    columns,
    state: { sorting, rowSelection: selection, globalFilter: query, pagination: { pageIndex, pageSize: 8 } },
    getRowId: (row) => row.id,
    onSortingChange: setSorting,
    onRowSelectionChange: setSelection,
    autoResetPageIndex: false,
    globalFilterFn: (row, _, value: string) => `${row.original.id} ${fields.map((f) => f.value(row.original)).join(" ")}`.toLowerCase().includes(value.trim().toLowerCase()),
    getColumnCanGlobalFilter: () => true,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const filtered = table.getFilteredRowModel().rows;
  const pages = Math.max(1, table.getPageCount());
  if (pageIndex > pages - 1) setPageIndex(pages - 1);
  // Only act on selected rows the current filters still show.
  const selected = filtered.filter((r) => r.getIsSelected()).map((r) => r.original);

  function exportRows() {
    const source = selected.length ? selected : table.getSortedRowModel().rows.map((r) => r.original);
    downloadCsv(filename, [fields.map((f) => f.header), ...source.map((row) => fields.map((f) => f.value(row)))]);
  }

  return (
    <section className="card max-md:p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">{title}</h2>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative min-w-0 basis-full sm:w-56 sm:basis-auto">
            <Search size={15} className="pointer-events-none absolute left-3 top-3 text-muted" />
            <input aria-label="ค้นหาในตาราง" value={query} onChange={(e) => { setQuery(e.target.value); setPageIndex(0); }} placeholder="ค้นหา..." className="h-10 w-full rounded-xl bg-secondary pl-9 pr-3 placeholder:text-muted" />
          </div>
          <Select className="md:hidden" label="เรียงลำดับ" value={sortLabel} options={["เรียงตามเดิม", ...sortOptions.map((o) => o.label)]}
            onValueChange={(v) => { const o = sortOptions.find((x) => x.label === v); setSorting(o ? [{ id: o.id, desc: o.desc }] : []); setPageIndex(0); }} />
          {filter && <Select label={filter.label} value={choice} onValueChange={(v) => { setChoice(v); setPageIndex(0); }} options={[filter.all, ...filter.options]} />}
          <Button variant="secondary" className="h-10 border" onClick={exportRows} disabled={!filtered.length}><Download size={15} />ส่งออก CSV</Button>
        </div>
      </div>

      {selected.length > 0 && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-primary px-4 py-2">
          <span>เลือก {selected.length} รายการ</span>
          <Button onClick={() => setDeleting(selected.map((r) => r.id))}>ลบที่เลือก</Button>
        </div>
      )}

      <ul className="divide-y md:hidden">
        {table.getRowModel().rows.map(({ original: row }) => (
          <li key={row.id} className="flex items-center gap-1 py-3">
            <div className="min-w-0 flex-1">
              {mobile ? mobile(row) : (
                <>
                  <p className="truncate font-medium">{fields[0].value(row)}</p>
                  <p className="label truncate">{fields.slice(1).map((f) => f.value(row)).filter(Boolean).join(" · ")}</p>
                </>
              )}
            </div>
            {rowMenu(row)}
          </li>
        ))}
      </ul>

      <div className="relative hidden overflow-x-auto md:block" tabIndex={0} role="region" aria-label={`ตาราง ${title}`}>
        <table className="w-full min-w-[760px] text-left">
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id} className="border-b">
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
                  const content = flexRender(header.column.columnDef.header, header.getContext());
                  return (
                    <th key={header.id} scope="col" aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined} className="whitespace-nowrap px-2 py-3 text-[11px] font-normal text-muted">
                      {header.column.getCanSort() ? <button type="button" onClick={header.column.getToggleSortingHandler()} className="flex items-center gap-1.5 hover:text-foreground">{content}<Icon size={12} /></button> : content}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} data-selected={row.getIsSelected() || undefined} className="border-b transition-colors last:border-0 hover:bg-secondary data-[selected]:bg-secondary">
                {row.getVisibleCells().map((cell) => <td key={cell.id} className="whitespace-nowrap px-2 py-3">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length && <EmptyState title="ไม่พบข้อมูล" hint="ไม่มีรายการที่ตรงกับเงื่อนไขนี้" action={(query || (filter && choice !== filter.all)) && <Button onClick={() => { setQuery(""); setChoice(filter?.all ?? ""); }}>ล้างตัวกรอง</Button>} />}

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="label">{filtered.length} รายการ · หน้า {Math.min(pageIndex, pages - 1) + 1} จาก {pages}</p>
        <div className="flex gap-1">
          <Button variant="secondary" size="icon" className="size-9 border" aria-label="หน้าก่อนหน้า" disabled={pageIndex === 0} onClick={() => setPageIndex((p) => p - 1)}><ChevronLeft size={16} /></Button>
          <Button variant="secondary" size="icon" className="size-9 border" aria-label="หน้าถัดไป" disabled={pageIndex >= pages - 1} onClick={() => setPageIndex((p) => p + 1)}><ChevronRight size={16} /></Button>
        </div>
      </div>

      <Dialog open={!!viewing} onOpenChange={(open) => !open && setViewing(null)} title="รายละเอียด" description={viewing?.id ?? ""}>
        {viewing && (
          <dl className="divide-y">
            {fields.map((f) => <div key={f.key} className="flex justify-between gap-4 py-3"><dt className="text-muted">{f.header}</dt><dd className="text-right">{f.cell?.(viewing) ?? f.value(viewing)}</dd></div>)}
          </dl>
        )}
      </Dialog>
      <ConfirmDialog open={deleting.length > 0} onOpenChange={(open) => !open && setDeleting([])} title={`ลบ ${deleting.length} รายการ?`} description="เมื่อลบแล้วจะกู้คืนไม่ได้" confirmLabel="ลบ"
        onConfirm={() => { onDelete(deleting); setSelection({}); setDeleting([]); }} />
    </section>
  );
}
