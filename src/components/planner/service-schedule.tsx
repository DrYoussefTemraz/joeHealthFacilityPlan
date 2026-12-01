import { Badge } from "@/components/badge";
import {
  servicePriceStatusLabels,
  servicePriceStatusVariants,
} from "@/components/labels";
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
        <p className="mt-6 rounded-2xl border border-dashed border-border bg-muted p-6 text-sm text-muted-foreground">
          No services selected yet. Open a room and add services from its
          Services section.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[64rem] border-collapse text-sm">
            <caption className="sr-only">
              Aggregated service list with quantities, duration and EGP charges
            </caption>
            <thead>
              <tr className="border-b border-border">
                <th
                  scope="col"
                  className="p-4 text-left font-medium text-muted-foreground"
                >
                  Service
                </th>
                <th
                  scope="col"
                  className="p-4 text-left font-medium text-muted-foreground"
                >
                  Department
                </th>
                <th
                  scope="col"
                  className="p-4 text-left font-medium text-muted-foreground"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="p-4 text-right font-medium text-muted-foreground"
                >
                  Qty
                </th>
                <th
                  scope="col"
                  className="p-4 text-right font-medium text-muted-foreground"
                >
                  Rooms
                </th>
                <th
                  scope="col"
                  className="p-4 text-right font-medium text-muted-foreground"
                >
                  Duration
                </th>
                <th
                  scope="col"
                  className="p-4 text-right font-medium text-muted-foreground"
                >
                  Charge
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.service.id}
                  className="border-b border-border last:border-0"
                >
                  <th scope="row" className="p-4 text-left">
                    <p className="font-medium">{row.service.name}</p>
                    <p className="mt-0.5 text-xs font-normal text-muted-foreground">
                      {row.service.code} · {row.service.category} ·{" "}
                      {row.service.unit}
                    </p>
                  </th>
                  <td className="p-4 text-muted-foreground">
                    {row.service.department}
                  </td>
                  <td className="p-4">
                    <Badge
                      variant={
                        servicePriceStatusVariants[row.service.priceStatus]
                      }
                    >
                      {servicePriceStatusLabels[row.service.priceStatus]}
                    </Badge>
                  </td>
                  <td className="p-4 text-right">{row.quantity}</td>
                  <td className="p-4 text-right text-muted-foreground">
                    {row.roomCount}
                  </td>
                  <td className="p-4 text-right text-muted-foreground">
                    {formatDuration(row.durationMinutes)}
                  </td>
                  <td className="p-4 text-right font-medium">
                    {row.service.priceStatus === "Priced"
                      ? formatEgp(row.chargeEgp)
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border bg-muted/50">
                <th scope="row" colSpan={6} className="p-4 text-left">
                  Total priced service charges
                </th>
                <td className="p-4 text-right font-semibold">
                  {formatEgp(totalEgp)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
