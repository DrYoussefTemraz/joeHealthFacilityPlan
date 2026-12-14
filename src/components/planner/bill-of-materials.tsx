import { assetCategoryLabels } from "@/components/labels";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { formatCurrency } from "@/lib/format";
import {
  ASSET_PRIORITY_ORDER,
  type BillOfMaterialsRow,
} from "@/lib/planner";

import { AssetPriorityBadge } from "./assets/priority-badge";

type BillOfMaterialsProps = {
  rows: BillOfMaterialsRow[];
};

export function BillOfMaterials({ rows }: BillOfMaterialsProps) {
  const totalCents = rows.reduce(
    (total, row) => total + row.extendedCostCents,
    0,
  );
  const priorityTotals = ASSET_PRIORITY_ORDER.map((priority) => {
    const priorityRows = rows.filter((row) => row.priority === priority);
    return {
      priority,
      lineCount: priorityRows.length,
      quantity: priorityRows.reduce(
        (total, row) => total + row.quantity,
        0,
      ),
      costCents: priorityRows.reduce(
        (total, row) => total + row.extendedCostCents,
        0,
      ),
    };
  }).filter((group) => group.lineCount > 0);

  return (
    <section id="bill-of-materials" className="mt-12 scroll-mt-32">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Bill of materials
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Every placed item, aggregated across the building and the external
            oxygen compound. Unit costs are preliminary planning estimates, not
            procurement quotes.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            <GlossaryTerm term="setupPriority">Setup priority</GlossaryTerm>{" "}
            groups the order of delivery. The same item can appear more than
            once when rooms use different priorities.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          {rows.length} {rows.length === 1 ? "line" : "lines"} ·{" "}
          <span className="font-semibold text-foreground">
            {formatCurrency(totalCents)}
          </span>
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState className="mt-6 p-6 text-sm">
          The bill of materials is empty. Add rooms and items above to build it.
        </EmptyState>
      ) : (
        <>
          <div className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {priorityTotals.map((group) => (
              <div
                key={group.priority}
                className="rounded-xl border border-border bg-card px-3 py-2 shadow-sm"
              >
                <AssetPriorityBadge priority={group.priority} />
                <p className="mt-2 text-xs text-muted-foreground">
                  {group.lineCount}{" "}
                  {group.lineCount === 1 ? "line" : "lines"} ·{" "}
                  {group.quantity} unit{group.quantity === 1 ? "" : "s"}
                </p>
                <p className="text-sm font-semibold">
                  {formatCurrency(group.costCents)}
                </p>
              </div>
            ))}
          </div>

          <DataTable
            className="mt-4"
            tableClassName="min-w-[52rem]"
            caption="Aggregated item list with setup priority, quantities and costs"
            rowHeaderIndex={2}
            columns={[
              { key: "priority", label: "Priority" },
              { key: "category", label: "Category" },
              { key: "item", label: "Item" },
              { key: "quantity", label: "Qty", align: "right" },
              { key: "rooms", label: "Locations", align: "right" },
              { key: "unitCost", label: "Unit cost", align: "right" },
              { key: "total", label: "Total", align: "right" },
            ]}
            rows={rows.map((row) => ({
              id: `${row.asset.id}:${row.priority}`,
              header: true,
              cells: [
                <AssetPriorityBadge
                  key="priority"
                  priority={row.priority}
                />,
                <span key="category" className="text-muted-foreground">
                  {assetCategoryLabels[row.asset.category]}
                </span>,
                <span key="item" className="font-medium">
                  {row.asset.name}
                </span>,
                row.quantity,
                <span key="rooms" className="text-muted-foreground">
                  {row.roomCount}
                </span>,
                <span key="unit-cost" className="text-muted-foreground">
                  {formatCurrency(row.asset.unitCostCents)}
                </span>,
                <span key="total" className="font-medium">
                  {formatCurrency(row.extendedCostCents)}
                </span>,
              ],
            }))}
            footer={
              <tr className="border-t border-border bg-muted/50">
                <th scope="row" colSpan={6} className="p-4 text-left">
                  Total estimated asset cost
                </th>
                <td className="p-4 text-right font-semibold">
                  {formatCurrency(totalCents)}
                </td>
              </tr>
            }
          />
        </>
      )}
    </section>
  );
}
