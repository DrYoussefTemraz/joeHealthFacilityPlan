"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { ServicePrice } from "@/components/ui/price";
import { Select } from "@/components/ui/select";
import type {
  ServiceCategoryDef,
  ServiceDepartment,
  ServiceSpecialty,
} from "@/lib/types";

import { ServicePicker } from "../services/service-picker";
import { ServiceRow } from "../services/service-row";
import type { RoomServiceView } from "./types";

type RoomServiceSectionProps = {
  roomName: string;
  departmentCode?: string;
  view: RoomServiceView;
  serviceDepartments: ServiceDepartment[];
  serviceCategories: ServiceCategoryDef[];
  serviceSpecialties: ServiceSpecialty[];
  readOnly?: boolean;
  onDepartmentChange: (departmentCode?: string) => void;
  onAddService: (serviceId: string) => void;
  onRemoveService: (placedServiceId: string) => void;
};

export function RoomServiceSection({
  roomName,
  departmentCode,
  view,
  serviceDepartments,
  serviceCategories,
  serviceSpecialties,
  readOnly = false,
  onDepartmentChange,
  onAddService,
  onRemoveService,
}: RoomServiceSectionProps) {
  return (
    <div className="mt-4 border-t border-border pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <p className="text-xs font-semibold">Services provided</p>
        <p className="text-xs text-muted-foreground">
          {view.count} {view.count === 1 ? "service" : "services"} ·{" "}
          <ServicePrice
            egp={view.chargeEgp}
            className="font-medium tabular-nums text-foreground"
          />
        </p>
      </div>

      <div className="space-y-3">
        <Field label="Service department profile">
          <Select
            disabled={readOnly}
            value={departmentCode ?? ""}
            onChange={(event) =>
              onDepartmentChange(event.currentTarget.value || undefined)
            }
            placeholder="All compatible services"
            options={view.departmentOptions}
            className="text-xs"
          />
        </Field>

        {view.rows.length === 0 ? (
          <EmptyState>
            No services selected. Choose a department profile, then add services
            below.
          </EmptyState>
        ) : (
          <ul className="space-y-1">
            {view.rows.map((row) => (
              <ServiceRow
                key={row.placedServiceId}
                row={row}
                roomName={roomName}
                readOnly={readOnly}
                onRemove={onRemoveService}
              />
            ))}
          </ul>
        )}

        {readOnly ? (
          <p className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
            View only: changing room services requires Fit-out edit permission.
          </p>
        ) : (
          <ServicePicker
            key={departmentCode ?? "all"}
            roomName={roomName}
            departmentCode={departmentCode}
            compatibleServices={view.compatibleServices}
            serviceDepartments={serviceDepartments}
            serviceCategories={serviceCategories}
            serviceSpecialties={serviceSpecialties}
            placedServiceIds={view.placedServiceIds}
            onAddService={onAddService}
          />
        )}
      </div>
    </div>
  );
}
