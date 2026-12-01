"use client";

import { useMemo, useState } from "react";

import { Badge } from "@/components/badge";
import {
  servicePriceStatusLabels,
  servicePriceStatusVariants,
} from "@/components/labels";
import { formatDuration, formatEgp } from "@/lib/format";
import { getCompatibleServices } from "@/lib/planner";
import type { PlannerCatalog, RoomTemplate } from "@/lib/types";

type ServicePickerProps = {
  room: RoomTemplate;
  departmentCode?: string;
  catalog: PlannerCatalog;
  placedServiceIds: Set<string>;
  onAddService: (serviceId: string) => void;
};

export function ServicePicker({
  room,
  departmentCode,
  catalog,
  placedServiceIds,
  onAddService,
}: ServicePickerProps) {
  const [query, setQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState(
    departmentCode || "all",
  );
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [priceFilter, setPriceFilter] = useState("all");
  const [selectedServiceId, setSelectedServiceId] = useState("");

  const compatibleServices = useMemo(
    () => getCompatibleServices(catalog, room),
    [catalog, room],
  );

  const departments = useMemo(() => {
    const codes = new Set(compatibleServices.map((service) => service.departmentCode));
    return catalog.serviceDepartments
      .filter((department) => codes.has(department.code))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [catalog.serviceDepartments, compatibleServices]);

  const categories = useMemo(() => {
    const names = new Set(compatibleServices.map((service) => service.category));
    return catalog.serviceCategories
      .filter((category) => names.has(category.name))
      .map((category) => category.name);
  }, [catalog.serviceCategories, compatibleServices]);

  const specialties = useMemo(() => {
    const codes = new Set(compatibleServices.map((service) => service.specialtyCode));
    return catalog.serviceSpecialties
      .filter((specialty) => codes.has(specialty.code))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [catalog.serviceSpecialties, compatibleServices]);

  const filteredServices = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return compatibleServices.filter((service) => {
      if (departmentFilter !== "all" && service.departmentCode !== departmentFilter) {
        return false;
      }
      if (categoryFilter !== "all" && service.category !== categoryFilter) {
        return false;
      }
      if (
        specialtyFilter !== "all" &&
        service.specialtyCode !== specialtyFilter
      ) {
        return false;
      }
      if (priceFilter !== "all" && service.priceStatus !== priceFilter) {
        return false;
      }
      if (!needle) {
        return true;
      }
      return [
        service.name,
        service.code,
        service.department,
        service.specialty,
        service.category,
        service.arabicName ?? "",
        service.synonyms ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [
    compatibleServices,
    query,
    departmentFilter,
    categoryFilter,
    specialtyFilter,
    priceFilter,
  ]);

  const groupedServices = useMemo(() => {
    return catalog.serviceCategories
      .map((category) => ({
        category: category.name,
        services: filteredServices.filter(
          (service) => service.category === category.name,
        ),
      }))
      .filter((group) => group.services.length > 0);
  }, [catalog.serviceCategories, filteredServices]);

  const selectedService = filteredServices.find(
    (service) => service.id === selectedServiceId,
  );

  return (
    <details className="mt-3 rounded-xl border border-border bg-background">
      <summary className="cursor-pointer list-none px-3 py-2.5 text-sm font-semibold text-brand [&::-webkit-details-marker]:hidden">
        + Add service to {room.name}
      </summary>

      <div className="space-y-3 border-t border-border p-3">
        <label className="block">
          <span className="sr-only">Search compatible services</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelectedServiceId("");
            }}
            placeholder="Search service name, code, Arabic name or synonym…"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
          />
        </label>

        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
              Department
            </span>
            <select
              value={departmentFilter}
              onChange={(event) => {
                setDepartmentFilter(event.currentTarget.value);
                setSelectedServiceId("");
              }}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <option value="all">All compatible departments</option>
              {departments.map((department) => (
                <option key={department.code} value={department.code}>
                  {department.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
              Category
            </span>
            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.currentTarget.value);
                setSelectedServiceId("");
              }}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
              Specialty
            </span>
            <select
              value={specialtyFilter}
              onChange={(event) => {
                setSpecialtyFilter(event.currentTarget.value);
                setSelectedServiceId("");
              }}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <option value="all">All specialties</option>
              {specialties.map((specialty) => (
                <option key={specialty.code} value={specialty.code}>
                  {specialty.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
              Price status
            </span>
            <select
              value={priceFilter}
              onChange={(event) => {
                setPriceFilter(event.currentTarget.value);
                setSelectedServiceId("");
              }}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <option value="all">All price statuses</option>
              <option value="Priced">Priced</option>
              <option value="Unpriced">Unpriced</option>
              <option value="Not Billable">Not billable</option>
            </select>
          </label>
        </div>

        <label className="block">
          <span className="sr-only">Choose a service</span>
          <select
            value={selectedServiceId}
            onChange={(event) => setSelectedServiceId(event.currentTarget.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <option value="">
              {filteredServices.length === 0
                ? "No matching services"
                : `Choose from ${filteredServices.length} compatible services…`}
            </option>
            {groupedServices.map((group) => (
              <optgroup key={group.category} label={group.category}>
                {group.services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} · {service.department}
                    {placedServiceIds.has(service.id) ? " (added)" : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        {selectedService ? (
          <div className="rounded-lg border border-border bg-muted/40 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{selectedService.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {selectedService.code} · {selectedService.department} ·{" "}
                  {selectedService.specialty}
                </p>
              </div>
              <Badge
                variant={
                  servicePriceStatusVariants[selectedService.priceStatus]
                }
              >
                {servicePriceStatusLabels[selectedService.priceStatus]}
              </Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>Unit: {selectedService.unit}</span>
              <span>
                Duration: {formatDuration(selectedService.durationMinutes ?? 0)}
              </span>
              {selectedService.priceStatus === "Priced" &&
              selectedService.chargeAmountEgp !== null ? (
                <span className="font-medium text-foreground">
                  {formatEgp(selectedService.chargeAmountEgp)} per{" "}
                  {selectedService.unit.toLowerCase()}
                </span>
              ) : null}
            </div>
            {selectedService.description ? (
              <p className="mt-2 line-clamp-3 text-xs leading-5 text-muted-foreground">
                {selectedService.description}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            Only services compatible with this room type are listed.
          </p>
          <button
            type="button"
            disabled={!selectedServiceId}
            onClick={() => {
              if (!selectedServiceId) {
                return;
              }
              onAddService(selectedServiceId);
              setSelectedServiceId("");
            }}
            className="rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-brand-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add service
          </button>
        </div>
      </div>
    </details>
  );
}
