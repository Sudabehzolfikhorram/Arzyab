import { ArrowLeft2, ArrowRight2 } from "iconsax-react";
import { useEffect, useState } from "react";
import { faNum } from "@/lib/fa";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";
import { Select } from "./overlays";
import { Button } from "./primitives";

export const PAGE_SIZES = [10, 15, 20, 30];

/** Page state for a table; resets to the first page when the list or page size changes. */
export function usePagination<T>(list: T[], storageKey: string, resetKey?: unknown) {
  const [size, setSizeState] = useState<number>(() => {
    try {
      const v = Number(localStorage.getItem(`arzyab.pageSize.${storageKey}`));
      return PAGE_SIZES.includes(v) ? v : 10;
    } catch {
      return 10;
    }
  });
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(list.length / size));
  useEffect(() => setPage(1), [resetKey, size]);
  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);
  const setSize = (n: number) => {
    setSizeState(n);
    try {
      localStorage.setItem(`arzyab.pageSize.${storageKey}`, String(n));
    } catch {
      /* per-viewer convenience only */
    }
  };
  const current = Math.min(page, pages);
  return { items: list.slice((current - 1) * size, current * size), page: current, pages, size, setPage, setSize, total: list.length };
}

function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(pages - 1, page + 1);
  if (from > 2) out.push("…");
  for (let i = from; i <= to; i++) out.push(i);
  if (to < pages - 1) out.push("…");
  out.push(pages);
  return out;
}

/** Footer for a table: rows-per-page on one side, range and page buttons on the other. */
export function TablePagination({ p, className, unit = "ردیف" }: { p: ReturnType<typeof usePagination<unknown>>; className?: string; unit?: string }) {
  if (!p.total) return null;
  const from = (p.page - 1) * p.size + 1;
  const to = Math.min(p.total, p.page * p.size);
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5", className)}>
      <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
        <span>نمایش</span>
        <Select
          aria-label="تعداد ردیف در هر صفحه"
          className="h-8 w-[72px] text-[13px]"
          value={String(p.size)}
          onValueChange={(v) => p.setSize(Number(v))}
          options={PAGE_SIZES.map((n) => ({ value: String(n), label: faNum(n) }))}
        />
        <span>
          {unit} در هر صفحه · {faNum(from)} تا {faNum(to)} از {faNum(p.total)}
        </span>
      </div>
      {p.pages > 1 && (
        <nav className="flex items-center gap-1" aria-label="صفحه‌بندی">
          <Button variant="ghost" size="icon-sm" aria-label="صفحه قبل" disabled={p.page === 1} onClick={() => p.setPage(p.page - 1)}>
            <Icon icon={ArrowRight2} size={16} />
          </Button>
          {pageList(p.page, p.pages).map((n, i) =>
            n === "…" ? (
              <span key={`e${i}`} className="w-6 text-center text-muted-foreground">
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                aria-current={n === p.page ? "page" : undefined}
                onClick={() => p.setPage(n)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg text-[13px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
                  n === p.page ? "bg-primary text-primary-foreground" : "text-foreground-alt hover:bg-accent",
                )}
              >
                {faNum(n)}
              </button>
            ),
          )}
          <Button variant="ghost" size="icon-sm" aria-label="صفحه بعد" disabled={p.page === p.pages} onClick={() => p.setPage(p.page + 1)}>
            <Icon icon={ArrowLeft2} size={16} />
          </Button>
        </nav>
      )}
    </div>
  );
}
