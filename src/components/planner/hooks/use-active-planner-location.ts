"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { Floor, PlacedRoom } from "@/lib/types";

export type PlannerLocation = {
  floorId: string;
  roomId: string | null;
};

function sameLocation(
  left: PlannerLocation | null,
  right: PlannerLocation,
): boolean {
  return (
    left?.floorId === right.floorId && (left?.roomId ?? null) === right.roomId
  );
}

/**
 * Tracks the floor/room nearest the top of the working viewport. Focus inside
 * a room wins immediately, so editing a room updates the navigator before the
 * next scroll event.
 */
export function useActivePlannerLocation(
  floors: Floor[],
  rooms: PlacedRoom[],
): {
  activeLocation: PlannerLocation | null;
  activateLocation: (location: PlannerLocation) => void;
} {
  const sortedFloors = useMemo(
    () => [...floors].sort((a, b) => a.level - b.level),
    [floors],
  );
  const [location, setLocation] = useState<PlannerLocation | null>(null);

  const activateLocation = useCallback((next: PlannerLocation) => {
    setLocation(next);
  }, []);

  const activeLocation = useMemo(() => {
    if (sortedFloors.length === 0) {
      return null;
    }

    const floor =
      sortedFloors.find((candidate) => candidate.id === location?.floorId) ??
      sortedFloors[0];
    const room =
      location?.roomId !== null && location?.roomId !== undefined
        ? rooms.find(
            (candidate) =>
              candidate.id === location.roomId &&
              candidate.floorId === floor.id,
          )
        : undefined;

    return {
      floorId: floor.id,
      roomId: room?.id ?? null,
    };
  }, [location, rooms, sortedFloors]);

  useEffect(() => {
    if (sortedFloors.length === 0) {
      return;
    }

    let frame = 0;

    const updateFromScroll = () => {
      frame = 0;
      const navBottom =
        document
          .getElementById("planner-nav")
          ?.getBoundingClientRect().bottom ?? 0;
      const locationCard = document.getElementById("planner-location-card");
      const cardRect = locationCard?.getBoundingClientRect();
      const cardHeight = locationCard?.offsetHeight ?? 120;
      const cardBottom =
        cardRect && cardRect.top <= navBottom + 8
          ? cardRect.bottom
          : navBottom + cardHeight;
      // Keep the threshold below the scroll-margin stops (scroll-mt-64) so a
      // room reached by the navigator or a #room- link stays selected.
      const threshold = cardBottom + 40;

      let nextFloorId = sortedFloors[0].id;
      let nextRoomId: string | null = null;
      const nodes = document.querySelectorAll<HTMLElement>(
        "[data-planner-floor], [data-planner-room]",
      );

      for (const node of nodes) {
        if (node.getBoundingClientRect().top > threshold) {
          break;
        }

        const floorId = node.dataset.plannerFloor;
        if (floorId) {
          nextFloorId = floorId;
          nextRoomId = null;
          continue;
        }

        const roomId = node.dataset.plannerRoom;
        if (roomId) {
          nextFloorId = node.dataset.plannerRoomFloor ?? nextFloorId;
          nextRoomId = roomId;
        }
      }

      const next = { floorId: nextFloorId, roomId: nextRoomId };
      setLocation((current) =>
        sameLocation(current, next) ? current : next,
      );
    };

    const requestUpdate = () => {
      if (frame !== 0) {
        return;
      }
      frame = window.requestAnimationFrame(updateFromScroll);
    };

    const handleFocus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const roomNode = target.closest<HTMLElement>("[data-planner-room]");
      if (roomNode?.dataset.plannerRoom) {
        setLocation({
          floorId: roomNode.dataset.plannerRoomFloor ?? sortedFloors[0].id,
          roomId: roomNode.dataset.plannerRoom,
        });
        return;
      }

      const floorNode = target.closest<HTMLElement>("[data-planner-floor]");
      if (floorNode?.dataset.plannerFloor) {
        setLocation({
          floorId: floorNode.dataset.plannerFloor,
          roomId: null,
        });
      }
    };

    updateFromScroll();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    document.addEventListener("focusin", handleFocus);

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      document.removeEventListener("focusin", handleFocus);
    };
  }, [rooms.length, sortedFloors]);

  return { activeLocation, activateLocation };
}
