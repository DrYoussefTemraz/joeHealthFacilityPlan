"use client";

import { useMemo, useState } from "react";

import { roomCategoryLabels } from "@/components/labels";
import { Select } from "@/components/ui/select";
import {
  DEFAULT_EXTERNAL_OXYGEN_AREA_SQM,
  DEFAULT_OXYGEN_TANK_VOLUME_L,
  getAllowedRoomCategoriesForFloor,
  getRoomCategoryOrder,
  isRoomTemplateAllowedOnFloor,
  OXYGEN_TANK_TEMPLATE_ID,
} from "@/lib/planner";
import type { Floor, PlannerCatalog } from "@/lib/types";

import { OxygenTankAddPrompt } from "./oxygen-tank-add-prompt";

type FloorRoomPickerProps = {
  floor: Floor;
  catalog: PlannerCatalog;
  onAddRoom: (templateId: string, oxygenTankVolumeL?: number) => void;
  onAddExternalOxygen: (tank: { volumeL: number; areaSqm: number }) => void;
  announce: (message: string) => void;
  label?: string;
};

function toNonNegativeNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function FloorRoomPicker({
  floor,
  catalog,
  onAddRoom,
  onAddExternalOxygen,
  announce,
  label = "Add a room",
}: FloorRoomPickerProps) {
  const [oxygenPromptOpen, setOxygenPromptOpen] = useState(false);
  const [oxygenVolumeInput, setOxygenVolumeInput] = useState(
    String(DEFAULT_OXYGEN_TANK_VOLUME_L),
  );
  const [oxygenAreaInput, setOxygenAreaInput] = useState(
    String(DEFAULT_EXTERNAL_OXYGEN_AREA_SQM),
  );

  const groups = useMemo(
    () =>
      getRoomCategoryOrder(catalog.vertical)
        .filter((category) => {
          const allowed = getAllowedRoomCategoriesForFloor(
            floor.kind,
            catalog.vertical,
          );
          return allowed === null || allowed.includes(category);
        })
        .map((category) => ({
          category,
          rooms: catalog.roomTemplates
            .filter(
              (room) =>
                room.category === category &&
                isRoomTemplateAllowedOnFloor(
                  room,
                  floor.kind,
                  catalog.vertical,
                ),
            )
            .sort((a, b) => a.name.localeCompare(b.name)),
        }))
        .filter((group) => group.rooms.length > 0),
    [catalog.roomTemplates, catalog.vertical, floor.kind],
  );

  if (floor.kind === "parking") {
    return null;
  }

  function closeOxygenPrompt() {
    setOxygenPromptOpen(false);
    setOxygenVolumeInput(String(DEFAULT_OXYGEN_TANK_VOLUME_L));
    setOxygenAreaInput(String(DEFAULT_EXTERNAL_OXYGEN_AREA_SQM));
  }

  return (
    <div className="min-w-0">
      <Select
        value=""
        onChange={(event) => {
          const templateId = event.currentTarget.value;
          if (!templateId) {
            return;
          }
          if (templateId === OXYGEN_TANK_TEMPLATE_ID) {
            setOxygenPromptOpen(true);
            setOxygenVolumeInput(String(DEFAULT_OXYGEN_TANK_VOLUME_L));
            setOxygenAreaInput(String(DEFAULT_EXTERNAL_OXYGEN_AREA_SQM));
            return;
          }
          setOxygenPromptOpen(false);
          onAddRoom(templateId);
        }}
        placeholder={`+ ${label}…`}
        groups={groups.map((group) => ({
          label: roomCategoryLabels[group.category],
          options: group.rooms.map((room) => ({
            value: room.id,
            label: room.name,
          })),
        }))}
        fullWidth={false}
        className="rounded-full py-2 text-xs font-semibold"
        aria-label={`Add room to ${floor.name}`}
      />

      {oxygenPromptOpen ? (
        <OxygenTankAddPrompt
          floorKind={floor.kind}
          volumeInput={oxygenVolumeInput}
          areaInput={oxygenAreaInput}
          onVolumeChange={setOxygenVolumeInput}
          onAreaChange={setOxygenAreaInput}
          onAddIndoor={() => {
            const volumeL = toNonNegativeNumber(oxygenVolumeInput);
            if (volumeL <= 0) {
              return;
            }
            onAddRoom(OXYGEN_TANK_TEMPLATE_ID, volumeL);
            closeOxygenPrompt();
          }}
          onAddExternal={() => {
            const volumeL = toNonNegativeNumber(oxygenVolumeInput);
            const areaSqm = toNonNegativeNumber(oxygenAreaInput);
            if (volumeL <= 0 || areaSqm <= 0) {
              return;
            }
            onAddExternalOxygen({ volumeL, areaSqm });
            announce(
              `Added a ${volumeL.toLocaleString("en-US")} L external oxygen tank to the site compound.`,
            );
            closeOxygenPrompt();
          }}
          onCancel={closeOxygenPrompt}
        />
      ) : null}
    </div>
  );
}
