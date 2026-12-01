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
      className={cn(
        "overflow-x-auto rounded-2xl border border-border bg-card",
        className,
      )}
    >
      <table
        className={cn("w-full border-collapse text-sm", tableClassName)}
      >
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "p-4 font-medium text-muted-foreground",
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
            <tr key={row.id} className="border-b border-border last:border-0">
              {row.cells.map((cell, index) => {
                const column = columns[index];
                const cellClassName = cn(
                  "p-4",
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
