"use client";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { ServiceTemplate } from "@/lib/types";

type ServiceSelectProps = {
  groups: Array<{ category: string; services: ServiceTemplate[] }>;
  filteredCount: number;
  selectedServiceId: string;
  placedServiceIds: ReadonlySet<string>;
  onChange: (serviceId: string) => void;
};

export function ServiceSelect({
  groups,
  filteredCount,
  selectedServiceId,
  placedServiceIds,
  onChange,
}: ServiceSelectProps) {
  return (
    <Field label="Choose a service" srOnly>
      <Select
        value={selectedServiceId}
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder={
          filteredCount === 0
            ? "No matching services"
            : `Choose from ${filteredCount} compatible services…`
        }
        groups={groups.map((group) => ({
          label: group.category,
          options: group.services.map((service) => {
            const added = placedServiceIds.has(service.id);
            return {
              value: service.id,
              label: `${service.name} · ${service.department}${
                added ? " (added)" : ""
              }`,
              disabled: added,
            };
          }),
        }))}
      />
    </Field>
  );
}
