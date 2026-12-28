"use client";

import { Icon } from "@/components/icons";
import { IconButton } from "@/components/ui/icon-button";
import type { PlacedRoom, RoomCategory, RoomTemplate } from "@/lib/types";

import { roomCategoryIcons } from "../planner-icons";

type RoomHeaderProps = {
  room: PlacedRoom;
  template: RoomTemplate;
  roomCategory: RoomCategory;
  expanded: boolean;
  showToggle?: boolean;
  readOnly?: boolean;
  canRemove?: boolean;
  onRename: (name: string) => void;
  onToggleExpanded: () => void;
  onRemove: () => void;
};

export function RoomHeader({
  room,
  template,
  roomCategory,
  expanded,
  showToggle = true,
  readOnly = false,
  canRemove = true,
  onRename,
  onToggleExpanded,
  onRemove,
}: RoomHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <span
          aria-hidden="true"
          className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"
        >
          <Icon
            name={roomCategoryIcons[roomCategory]}
            className="size-4"
          />
        </span>
        <div className="min-w-0 flex-1">
        {readOnly ? (
          <p className="px-1 py-0.5 text-sm font-semibold">{room.name}</p>
        ) : (
          <label className="block">
            <span className="sr-only">Room name</span>
            <input
              value={room.name}
              onChange={(event) => onRename(event.target.value)}
              className="w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold outline-none transition-colors hover:border-border focus:border-border focus-visible:ring-2 focus-visible:ring-brand"
            />
          </label>
        )}
        <p className="mt-1 line-clamp-2 px-1 text-xs leading-5 text-muted-foreground">
          {template.description}
        </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {showToggle ? (
          <button
            type="button"
            onClick={onToggleExpanded}
            aria-expanded={expanded}
            className="rounded-full px-2 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {expanded ? "Collapse" : "Expand"}
          </button>
        ) : null}
        {canRemove && !readOnly ? (
          <IconButton
            label={`Remove ${room.name}`}
            onClick={onRemove}
            className="size-7 rounded-full text-sm"
          >
            ×
          </IconButton>
        ) : null}
      </div>
    </div>
  );
}
