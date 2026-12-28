"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type {
  PlacedRoom,
  RoomTemplate,
  StaffingDepartment,
} from "@/lib/types";

type RoomStaffingFieldProps = {
  room: PlacedRoom;
  template: RoomTemplate;
  staffingDepartments: StaffingDepartment[];
  readOnly?: boolean;
  onChangeStaffingDepartment: (departmentId?: string) => void;
};

export function RoomStaffingField({
  room,
  template,
  staffingDepartments,
  readOnly = false,
  onChangeStaffingDepartment,
}: RoomStaffingFieldProps) {
  const defaultDepartment = staffingDepartments.find(
    (department) => department.id === template.defaultStaffingDepartmentId,
  );

  return (
    <div className="mt-3 rounded-xl border border-border bg-muted/40 p-3">
      <Field
        label="Staffing department"
        hint={
          defaultDepartment
            ? `Template default: ${defaultDepartment.name}. The Staffing & HR step groups this room under the selected department.`
            : "This room template has no default staffing department."
        }
      >
        <Select
          disabled={readOnly}
          value={room.staffingDepartmentId ?? ""}
          options={staffingDepartments.map((department) => ({
            value: department.id,
            label: department.name,
          }))}
          placeholder={
            defaultDepartment
              ? `Use template default (${defaultDepartment.name})`
              : "Use template default (none)"
          }
          onChange={(event) =>
            onChangeStaffingDepartment(event.currentTarget.value || undefined)
          }
          aria-label={`Staffing department for ${room.name}`}
          className="max-w-md"
        />
      </Field>
      {!readOnly && room.staffingDepartmentId ? (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2"
          onClick={() => onChangeStaffingDepartment(undefined)}
        >
          Use template default
        </Button>
      ) : null}
    </div>
  );
}
