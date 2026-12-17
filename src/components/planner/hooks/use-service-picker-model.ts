"use client";

import { useMemo } from "react";

import type {
  ServiceCategoryDef,
  ServiceDepartment,
  ServiceSpecialty,
  ServiceTemplate,
} from "@/lib/types";

import type { PlannerOption } from "../room/types";

/** The placeholder option and an unset filter both mean "no filter". */
function isAllFilter(value: string | undefined): boolean {
  return !value || value === "all";
}

type UseServicePickerModelOptions = {
  compatibleServices: ServiceTemplate[];
  serviceDepartments: ServiceDepartment[];
  serviceCategories: ServiceCategoryDef[];
  serviceSpecialties: ServiceSpecialty[];
  query: string;
  departmentFilter: string;
  categoryFilter: string;
  specialtyFilter: string;
  priceFilter: string;
  selectedServiceId: string;
};

export function useServicePickerModel({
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
}: UseServicePickerModelOptions): {
  departmentOptions: PlannerOption[];
  categoryOptions: PlannerOption[];
  specialtyOptions: PlannerOption[];
  filteredServices: ServiceTemplate[];
  groups: Array<{ category: string; services: ServiceTemplate[] }>;
  selectedService?: ServiceTemplate;
} {
  const departmentOptions = useMemo(() => {
    const codes = new Set(
      compatibleServices.map((service) => service.departmentCode),
    );
    return serviceDepartments
      .filter((department) => codes.has(department.code))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((department) => ({
        value: department.code,
        label: department.name,
      }));
  }, [compatibleServices, serviceDepartments]);

  const categoryOptions = useMemo(() => {
    const names = new Set(
      compatibleServices.map((service) => service.category),
    );
    return serviceCategories
      .filter((category) => names.has(category.name))
      .map((category) => ({
        value: category.name,
        label: category.name,
      }));
  }, [compatibleServices, serviceCategories]);

  const specialtyOptions = useMemo(() => {
    const codes = new Set(
      compatibleServices.map((service) => service.specialtyCode),
    );
    return serviceSpecialties
      .filter((specialty) => codes.has(specialty.code))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((specialty) => ({
        value: specialty.code,
        label: specialty.name,
      }));
  }, [compatibleServices, serviceSpecialties]);

  const filteredServices = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const department = isAllFilter(departmentFilter) ? "" : departmentFilter;
    const category = isAllFilter(categoryFilter) ? "" : categoryFilter;
    const specialty = isAllFilter(specialtyFilter) ? "" : specialtyFilter;
    const price = isAllFilter(priceFilter) ? "" : priceFilter;

    return compatibleServices.filter((service) => {
      if (department && service.departmentCode !== department) {
        return false;
      }
      if (category && service.category !== category) {
        return false;
      }
      if (specialty && service.specialtyCode !== specialty) {
        return false;
      }
      if (price && service.priceStatus !== price) {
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
    categoryFilter,
    compatibleServices,
    departmentFilter,
    priceFilter,
    query,
    specialtyFilter,
  ]);

  const groups = useMemo(
    () =>
      serviceCategories
        .map((category) => ({
          category: category.name,
          services: filteredServices.filter(
            (service) => service.category === category.name,
          ),
        }))
        .filter((group) => group.services.length > 0),
    [filteredServices, serviceCategories],
  );

  const selectedService = filteredServices.find(
    (service) => service.id === selectedServiceId,
  );

  return {
    departmentOptions,
    categoryOptions,
    specialtyOptions,
    filteredServices,
    groups,
    selectedService,
  };
}
