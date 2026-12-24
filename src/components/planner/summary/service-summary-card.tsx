import { ServicePrice } from "@/components/ui/price";
import { formatDuration } from "@/lib/format";
import type { ServiceSummary } from "@/lib/planner";

import { SummaryCard } from "./summary-card";
import { SummaryStat } from "./summary-stat";

type ServiceSummaryCardProps = {
  summary: ServiceSummary;
};

export function ServiceSummaryCard({ summary }: ServiceSummaryCardProps) {
  return (
    <SummaryCard title="Services" icon="stethoscope">
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <SummaryStat
          label="Services provided"
          value={summary.serviceCount}
        />
        <SummaryStat label="Distinct services" value={summary.distinctServices} />
        <SummaryStat
          label="Clinical services"
          value={summary.clinicalServiceCount}
        />
        <SummaryStat
          label="Estimated service time"
          value={formatDuration(summary.totalDurationMinutes)}
        />
      </dl>

      <div className="mt-4 rounded-xl bg-brand-soft p-3">
        <p className="text-xs font-medium text-muted-foreground">
          Priced service charges
        </p>
        <p className="mt-1 text-xl font-semibold">
          <ServicePrice egp={summary.chargeEgp} />
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {summary.pricedServiceCount} priced ·{" "}
          {summary.unpricedServiceCount} unpriced ·{" "}
          {summary.notBillableServiceCount} not billable
        </p>
      </div>
    </SummaryCard>
  );
}
