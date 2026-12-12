import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export type DataTableColumn = {
  key: string;
  label: string;
  align?: "left" | "right";
  className?: string;
};

export type DataTableRow = {
  id: string;
  cells: ReactNode[];
  header?: boolean;
};

type DataTableProps = {
  caption: string;
  columns: DataTableColumn[];
  rows: DataTableRow[];
  footer?: ReactNode;
  className?: string;
  tableClassName?: string;
  rowHeaderIndex?: number;
};

export function DataTable({
  caption,
  columns,
  rows,
  footer,
  className,
  tableClassName,
  rowHeaderIndex = 0,
}: DataTableProps) {
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className={cn(
        "overflow-x-auto rounded-2xl border border-border bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
        className,
      )}
    >
      <table
        className={cn(
          "w-full border-collapse text-sm tabular-nums",
          tableClassName,
        )}
      >
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="sticky top-0 z-10 border-b border-border bg-card">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
                  column.align === "right" ? "text-right" : "text-left",
                  column.className,
                )}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className="border-b border-border transition-colors last:border-0 hover:bg-muted/50"
            >
              {row.cells.map((cell, index) => {
                const column = columns[index];
                const cellClassName = cn(
                  "px-4 py-3",
                  column?.align === "right" ? "text-right" : "text-left",
                );

                if (row.header && index === rowHeaderIndex) {
                  return (
                    <th
                      key={column?.key ?? index}
                      scope="row"
                      className={cellClassName}
                    >
                      {cell}
                    </th>
                  );
                }

                return (
                  <td key={column?.key ?? index} className={cellClassName}>
                    {cell}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        {footer ? <tfoot>{footer}</tfoot> : null}
      </table>
    </div>
  );
}
