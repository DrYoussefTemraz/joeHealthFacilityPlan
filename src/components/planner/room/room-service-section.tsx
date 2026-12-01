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
  onDepartmentChange: (departmentCode?: string) => void;
  onAddService: (serviceId: string) => void;
  onChangeQuantity: (placedServiceId: string, delta: number) => void;
  onRemoveService: (placedServiceId: string) => void;
};

export function RoomServiceSection({
  roomName,
  departmentCode,
  view,
  serviceDepartments,
  serviceCategories,
  serviceSpecialties,
  onDepartmentChange,
  onAddService,
  onChangeQuantity,
  onRemoveService,
}: RoomServiceSectionProps) {
  return (
    <div className="mt-4 rounded-xl border border-border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2.5">
        <p className="text-xs font-semibold">Services</p>
        <p className="text-xs text-muted-foreground">
          {view.units} {view.units === 1 ? "unit" : "units"} ·{" "}
          <ServicePrice
            egp={view.chargeEgp}
            className="font-medium text-foreground"
          />
        </p>
      </div>

      <div className="space-y-3 p-3">
        <Field label="Service department profile">
          <Select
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
                onChangeQuantity={onChangeQuantity}
                onRemove={onRemoveService}
              />
            ))}
          </ul>
        )}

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
      </div>
    </div>
  );
}
