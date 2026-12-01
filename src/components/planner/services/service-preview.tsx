import { Badge } from "@/components/badge";
import {
  servicePriceStatusLabels,
  servicePriceStatusVariants,
} from "@/components/labels";
import { ServicePrice } from "@/components/ui/price";
import { formatDuration } from "@/lib/format";
import type { ServiceTemplate } from "@/lib/types";

type ServicePreviewProps = {
  service: ServiceTemplate;
};

export function ServicePreview({ service }: ServicePreviewProps) {
  return (
    <div className="rounded-lg border border-border bg-muted/40 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{service.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {service.code} · {service.department} · {service.specialty}
          </p>
        </div>
        <Badge variant={servicePriceStatusVariants[service.priceStatus]}>
          {servicePriceStatusLabels[service.priceStatus]}
        </Badge>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>Unit: {service.unit}</span>
        <span>Duration: {formatDuration(service.durationMinutes ?? 0)}</span>
        {service.priceStatus === "Priced" &&
        service.chargeAmountEgp !== null ? (
          <span className="font-medium text-foreground">
            <ServicePrice egp={service.chargeAmountEgp} /> per{" "}
            {service.unit.toLowerCase()}
          </span>
        ) : null}
      </div>
      {service.description ? (
        <p className="mt-2 line-clamp-3 text-xs leading-5 text-muted-foreground">
          {service.description}
        </p>
      ) : null}
    </div>
  );
}
