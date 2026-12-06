import { assetCategoryLabels } from "@/components/labels";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/lib/format";
import type { BillOfMaterialsRow } from "@/lib/planner";

type BillOfMaterialsProps = {
  rows: BillOfMaterialsRow[];
};

export function BillOfMaterials({ rows }: BillOfMaterialsProps) {
  const totalCents = rows.reduce(
    (total, row) => total + row.extendedCostCents,
    0,
  );

  return (
    <section id="bill-of-materials" className="mt-12 scroll-mt-28">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Bill of materials
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Every placed item, aggregated across the building. Unit costs are
            preliminary planning estimates, not procurement quotes.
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
        <DataTable
          className="mt-6"
          tableClassName="min-w-[46rem]"
          caption="Aggregated item list with quantities and costs"
          rowHeaderIndex={1}
          columns={[
            { key: "category", label: "Category" },
            { key: "item", label: "Item" },
            { key: "quantity", label: "Qty", align: "right" },
            { key: "rooms", label: "Rooms", align: "right" },
            { key: "unitCost", label: "Unit cost", align: "right" },
            { key: "total", label: "Total", align: "right" },
          ]}
          rows={rows.map((row) => ({
            id: row.asset.id,
            header: true,
            cells: [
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
              <th scope="row" colSpan={5} className="p-4 text-left">
                Total estimated asset cost
              </th>
              <td className="p-4 text-right font-semibold">
                {formatCurrency(totalCents)}
              </td>
            </tr>
          }
        />
      )}
    </section>
  );
}
