import { Badge } from "@/components/badge";
import {
  servicePriceStatusLabels,
  servicePriceStatusVariants,
} from "@/components/labels";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDuration, formatEgp } from "@/lib/format";
import type { ServiceScheduleRow } from "@/lib/planner";

type ServiceScheduleProps = {
  rows: ServiceScheduleRow[];
};

export function ServiceSchedule({ rows }: ServiceScheduleProps) {
  const totalEgp = rows.reduce((total, row) => total + row.chargeEgp, 0);
  const totalMinutes = rows.reduce(
    (total, row) => total + row.durationMinutes,
    0,
  );

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Service schedule
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Selected clinical and support services aggregated across the
            building. Charges are in Egyptian pounds and are kept separate from
            the USD equipment estimate.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          {rows.length} {rows.length === 1 ? "service" : "services"} ·{" "}
          {formatDuration(totalMinutes)} planned ·{" "}
          <span className="font-semibold text-foreground">
            {formatEgp(totalEgp)}
          </span>
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState className="mt-6 p-6 text-sm">
          No services selected yet. Open a room and add services from its
          Services section.
        </EmptyState>
      ) : (
        <DataTable
          className="mt-6"
          tableClassName="min-w-[64rem]"
          caption="Aggregated service list with quantities, duration and EGP charges"
          columns={[
            { key: "service", label: "Service" },
            { key: "department", label: "Department" },
            { key: "status", label: "Status" },
            { key: "quantity", label: "Qty", align: "right" },
            { key: "rooms", label: "Rooms", align: "right" },
            { key: "duration", label: "Duration", align: "right" },
            { key: "charge", label: "Charge", align: "right" },
          ]}
          rows={rows.map((row) => ({
            id: row.service.id,
            header: true,
            cells: [
              <span key="service">
                <span className="block font-medium">{row.service.name}</span>
                <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                  {row.service.code} · {row.service.category} ·{" "}
                  {row.service.unit}
                </span>
              </span>,
              <span key="department" className="text-muted-foreground">
                {row.service.department}
              </span>,
              <Badge
                key="status"
                variant={servicePriceStatusVariants[row.service.priceStatus]}
              >
                {servicePriceStatusLabels[row.service.priceStatus]}
              </Badge>,
              row.quantity,
              <span key="rooms" className="text-muted-foreground">
                {row.roomCount}
              </span>,
              <span key="duration" className="text-muted-foreground">
                {formatDuration(row.durationMinutes)}
              </span>,
              <span key="charge" className="font-medium">
                {row.service.priceStatus === "Priced"
                  ? formatEgp(row.chargeEgp)
                  : "—"}
              </span>,
            ],
          }))}
          footer={
            <tr className="border-t border-border bg-muted/50">
              <th scope="row" colSpan={6} className="p-4 text-left">
                Total priced service charges
              </th>
              <td className="p-4 text-right font-semibold">
                {formatEgp(totalEgp)}
              </td>
            </tr>
          }
        />
      )}
    </section>
  );
}
