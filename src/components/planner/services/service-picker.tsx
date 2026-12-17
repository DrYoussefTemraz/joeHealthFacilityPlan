"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import type {
  ServiceCategoryDef,
  ServiceDepartment,
  ServiceSpecialty,
  ServiceTemplate,
} from "@/lib/types";

import { useServicePickerModel } from "../hooks/use-service-picker-model";
import { ServiceFilterBar } from "./service-filter-bar";
import { ServicePreview } from "./service-preview";
import { ServiceSelect } from "./service-select";

type ServicePickerProps = {
  roomName: string;
  departmentCode?: string;
  compatibleServices: ServiceTemplate[];
  serviceDepartments: ServiceDepartment[];
  serviceCategories: ServiceCategoryDef[];
  serviceSpecialties: ServiceSpecialty[];
  placedServiceIds: ReadonlySet<string>;
  onAddService: (serviceId: string) => void;
};

export function ServicePicker({
  roomName,
  departmentCode,
  compatibleServices,
  serviceDepartments,
  serviceCategories,
  serviceSpecialties,
  placedServiceIds,
  onAddService,
}: ServicePickerProps) {
  const [query, setQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState(() =>
    departmentCode &&
    compatibleServices.some(
      (service) => service.departmentCode === departmentCode,
    )
      ? departmentCode
      : "all",
  );
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [priceFilter, setPriceFilter] = useState("all");
  const [selectedServiceId, setSelectedServiceId] = useState("");

  const {
    departmentOptions,
    categoryOptions,
    specialtyOptions,
    filteredServices,
    groups,
    selectedService,
  } = useServicePickerModel({
    compatibleServices,
    serviceDepartments,
    serviceCategories,
    serviceSpecialties,
    query,
    departmentFilter,
    categoryFilter,
    specialtyFilter,
    priceFilter,
    selectedServiceId,
  });

  function updateFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setSelectedServiceId("");
  }

  return (
    <Disclosure summary={`+ Add service to ${roomName}`}>
      <div className="space-y-3">
        <ServiceFilterBar
          query={query}
          departmentFilter={departmentFilter}
          categoryFilter={categoryFilter}
          specialtyFilter={specialtyFilter}
          priceFilter={priceFilter}
          departmentOptions={departmentOptions}
          categoryOptions={categoryOptions}
          specialtyOptions={specialtyOptions}
          onQueryChange={(value) => updateFilter(setQuery, value)}
          onDepartmentChange={(value) =>
            updateFilter(setDepartmentFilter, value)
          }
          onCategoryChange={(value) => updateFilter(setCategoryFilter, value)}
          onSpecialtyChange={(value) =>
            updateFilter(setSpecialtyFilter, value)
          }
          onPriceChange={(value) => updateFilter(setPriceFilter, value)}
        />

        <ServiceSelect
          groups={groups}
          filteredCount={filteredServices.length}
          selectedServiceId={selectedServiceId}
          placedServiceIds={placedServiceIds}
          onChange={setSelectedServiceId}
        />

        {selectedService ? (
          <ServicePreview service={selectedService} />
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            Only services compatible with this room type are listed.
          </p>
          <Button
            size="sm"
            disabled={!selectedServiceId}
            onClick={() => {
              if (!selectedServiceId) {
                return;
              }
              onAddService(selectedServiceId);
              setSelectedServiceId("");
            }}
          >
            Add service
          </Button>
        </div>
      </div>
    </Disclosure>
  );
}
