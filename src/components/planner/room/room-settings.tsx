"use client";

import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatArea } from "@/lib/format";
import type { PlacedRoom, RoomTemplate } from "@/lib/types";

type RoomSettingsProps = {
  room: PlacedRoom;
  template: RoomTemplate;
  onChangeArea: (areaSqm: number) => void;
};

function toNonNegativeNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function RoomSettings({
  room,
  template,
  onChangeArea,
}: RoomSettingsProps) {
  return (
    <Disclosure summary="Room settings" className="mt-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field
          label="Room area (m²)"
          hint={`Template default: ${formatArea(template.defaultAreaSqm)}`}
        >
          <Input
            type="number"
            min={0}
            step={1}
            inputMode="decimal"
            value={room.areaSqm}
            onChange={(event) =>
              onChangeArea(toNonNegativeNumber(event.currentTarget.value))
            }
            className="w-28"
            aria-label={`Room area for ${room.name}`}
          />
        </Field>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onChangeArea(template.defaultAreaSqm)}
        >
          Reset to template
        </Button>
      </div>
    </Disclosure>
  );
}
