"use client";

import { Badge } from "@/components/badge";
import {
  servicePriceStatusLabels,
  servicePriceStatusVariants,
} from "@/components/labels";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { ServicePrice } from "@/components/ui/price";
import { formatDuration } from "@/lib/format";

import type { RoomServiceRow } from "../room/types";

type ServiceRowProps = {
  row: RoomServiceRow;
  roomName: string;
  onChangeQuantity: (placedServiceId: string, delta: number) => void;
  onRemove: (placedServiceId: string) => void;
};

export function ServiceRow({
  row,
  roomName,
  onChangeQuantity,
  onRemove,
}: ServiceRowProps) {
  const { service, placedServiceId, quantity } = row;

  return (
    <li className="rounded-lg px-2 py-1.5 transition-colors hover:bg-muted">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium">{service.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
            <Badge variant={servicePriceStatusVariants[service.priceStatus]}>
              {servicePriceStatusLabels[service.priceStatus]}
            </Badge>
            <span>{service.unit}</span>
            <span>{formatDuration(service.durationMinutes ?? 0)}</span>
            {service.priceStatus === "Priced" &&
            service.chargeAmountEgp !== null ? (
              <span className="font-medium text-foreground">
                <ServicePrice egp={service.chargeAmountEgp} /> / unit
              </span>
            ) : null}
          </div>
        </div>
        <QuantityStepper
          value={quantity}
          onDecrease={() => onChangeQuantity(placedServiceId, -1)}
          onIncrease={() => onChangeQuantity(placedServiceId, 1)}
          onRemove={() => onRemove(placedServiceId)}
          decreaseLabel={`Decrease ${service.name} in ${roomName}`}
          increaseLabel={`Increase ${service.name} in ${roomName}`}
          removeLabel={`Remove ${service.name} from ${roomName}`}
        />
      </div>
    </li>
  );
}
