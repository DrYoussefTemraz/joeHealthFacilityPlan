"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  getPlannerRouteHref,
  getPlannerStepFromPathname,
  getPlannerStepHref,
} from "@/lib/routes/registry";
import type { BuildingPlan, Floor, PlacedRoom, PlannerVertical } from "@/lib/types";

import type { PlannerLocation } from "./use-active-planner-location";
import type { PlannerStepId } from "../planner-steps";

type UsePlannerStepNavigationOptions = {
  vertical: PlannerVertical;
  /** Step supplied by a section URL such as `/planner/hospitals/staffing`. */
  initialStep?: PlannerStepId;
  /** Steps the current viewer may open; omitted means all steps. */
  allowedSteps?: PlannerStepId[];
  /** Update the browser URL when the working step changes (planner pages only). */
  syncUrl?: boolean;
  building: BuildingPlan;
  hydrated: boolean;
  sortedFloors: Floor[];
  activateLocation: (location: PlannerLocation) => void;
};

/**
 * Writes the active step into the planner URL without a server navigation.
 * The stored search string is kept and the supplied hash restores deep links.
 */
function writeStepUrl(
  vertical: PlannerVertical,
  step: PlannerStepId,
  mode: "push" | "replace",
  hash = "",
): void {
  if (typeof window === "undefined") {
    return;
  }

  const target = `${getPlannerStepHref(vertical, step)}${window.location.search}${hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (current === target) {
    return;
  }

  if (mode === "push") {
    window.history.pushState(null, "", target);
  } else {
    window.history.replaceState(null, "", target);
  }
}

/**
 * Owns the working location of the step workspace: active step, selected
 * floor and room, expanded layout card, summary drawer and deep-link scrolling.
 * Keeping it out of the render container lets the planner compose small step
 * components instead of carrying navigation state itself.
 */
export function usePlannerStepNavigation({
  vertical,
  initialStep,
  allowedSteps,
  syncUrl = true,
  building,
  hydrated,
  sortedFloors,
  activateLocation,
}: UsePlannerStepNavigationOptions) {
  const fallbackStep = allowedSteps?.[0] ?? "site";
  const isAllowed = useCallback(
    (step: PlannerStepId) => !allowedSteps || allowedSteps.includes(step),
    [allowedSteps],
  );
  const [activeStep, setActiveStep] = useState<PlannerStepId>(
    initialStep && (!allowedSteps || allowedSteps.includes(initialStep))
      ? initialStep
      : fallbackStep,
  );
  const [selectedFloorId, setSelectedFloorId] = useState<string | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [expandedFloorId, setExpandedFloorId] = useState<
    string | null | undefined
  >(undefined);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [pendingScrollTarget, setPendingScrollTarget] = useState<string | null>(
    null,
  );
  const didHandleInitialHash = useRef(false);

  const effectiveSelectedFloorId =
    selectedFloorId && sortedFloors.some((floor) => floor.id === selectedFloorId)
      ? selectedFloorId
      : sortedFloors[0]?.id ?? null;
  const selectedFloor =
    sortedFloors.find((floor) => floor.id === effectiveSelectedFloorId) ?? null;
  const selectedFloorRooms = useMemo(
    () =>
      selectedFloor
        ? building.rooms.filter((room) => room.floorId === selectedFloor.id)
        : [],
    [building.rooms, selectedFloor],
  );
  const selectedRoom =
    selectedFloorRooms.find((room) => room.id === selectedRoomId) ?? null;
  const effectiveSelectedRoomId = selectedRoom?.id ?? null;
  const effectiveExpandedFloorId =
    expandedFloorId === undefined
      ? sortedFloors[0]?.id ?? null
      : expandedFloorId &&
          sortedFloors.some((floor) => floor.id === expandedFloorId)
        ? expandedFloorId
        : null;

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById(`step-heading-${activeStep}`)
        ?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [activeStep]);

  useEffect(() => {
    if (!pendingScrollTarget) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const element = document.getElementById(pendingScrollTarget);
      if (element) {
        const reduceMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        element.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "start",
        });
      }
      setPendingScrollTarget(null);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [pendingScrollTarget, activeStep, selectedFloorId, selectedRoomId]);

  useEffect(() => {
    if (!syncUrl) {
      return;
    }

    function handlePopState() {
      const step = getPlannerStepFromPathname(
        vertical,
        window.location.pathname,
      );
      if (step) {
        setActiveStep(isAllowed(step) ? step : fallbackStep);
        return;
      }

      const root = getPlannerRouteHref(vertical);
      const pathname =
        window.location.pathname.length > 1 &&
        window.location.pathname.endsWith("/")
          ? window.location.pathname.slice(0, -1)
          : window.location.pathname;
      if (pathname === root) {
        setActiveStep(fallbackStep);
      }
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [allowedSteps, fallbackStep, isAllowed, syncUrl, vertical]);

  useEffect(() => {
    function handleHashChange() {
      const hash = window.location.hash;

      if (
        hash === "#summary" ||
        hash === "#staffing" ||
        hash === "#site-limits" ||
        hash.startsWith("#room-")
      ) {
        setSummaryOpen(false);
      }

      if (hash === "#summary") {
        if (!isAllowed("review")) {
          return;
        }
        setActiveStep("review");
        if (syncUrl) {
          writeStepUrl(vertical, "review", "replace", hash);
        }
        setPendingScrollTarget("summary");
        return;
      }

      if (hash === "#staffing") {
        if (!isAllowed("staffing")) {
          return;
        }
        setActiveStep("staffing");
        if (syncUrl) {
          writeStepUrl(vertical, "staffing", "replace", hash);
        }
        setPendingScrollTarget("planner-workspace");
        return;
      }

      if (hash === "#site-limits") {
        if (!isAllowed("site")) {
          return;
        }
        setActiveStep("site");
        if (syncUrl) {
          writeStepUrl(vertical, "site", "replace", hash);
        }
        setPendingScrollTarget("site-limits");
        return;
      }

      if (hash.startsWith("#room-")) {
        const roomId = hash.slice("#room-".length);
        const room = building.rooms.find(
          (candidate) => candidate.id === roomId,
        );
        if (room && isAllowed("rooms")) {
          setActiveStep("rooms");
          if (syncUrl) {
            writeStepUrl(vertical, "rooms", "replace", hash);
          }
          setSelectedFloorId(room.floorId);
          setSelectedRoomId(room.id);
          setExpandedFloorId(room.floorId);
          activateLocation({ floorId: room.floorId, roomId: room.id });
          setPendingScrollTarget(`room-${room.id}`);
        }
      }
    }

    if (!hydrated) {
      return;
    }

    if (!didHandleInitialHash.current) {
      didHandleInitialHash.current = true;
      handleHashChange();
    }

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [activateLocation, allowedSteps, building.rooms, fallbackStep, hydrated, isAllowed, syncUrl, vertical]);

  function goToStep(step: PlannerStepId) {
    if (!isAllowed(step)) {
      return;
    }
    setActiveStep(step);
    if (syncUrl) {
      writeStepUrl(vertical, step, "push");
    }
    setPendingScrollTarget("planner-workspace");
  }

  function activateStep(
    step: PlannerStepId,
    target: string = "planner-workspace",
  ) {
    if (!isAllowed(step)) {
      return;
    }
    setActiveStep(step);
    if (syncUrl) {
      writeStepUrl(vertical, step, "push");
    }
    setPendingScrollTarget(target);
  }

  function openSummary() {
    setSummaryOpen(true);
  }

  function closeSummary() {
    setSummaryOpen(false);
  }

  function resetSelection() {
    setSelectedFloorId(null);
    setSelectedRoomId(null);
    setExpandedFloorId(undefined);
  }

  function toggleFloor(floorId: string) {
    setExpandedFloorId((current) => {
      const effective =
        current === undefined ? sortedFloors[0]?.id ?? null : current;
      return effective === floorId ? null : floorId;
    });
  }

  function focusFloor(floorId: string) {
    setExpandedFloorId(floorId);
    setPendingScrollTarget(`floor-${floorId}`);
  }

  function revealRoom(floorId: string, roomId: string) {
    setSelectedFloorId(floorId);
    setSelectedRoomId(roomId);
    setExpandedFloorId(floorId);
    activateLocation({ floorId, roomId });
    setPendingScrollTarget(`room-${roomId}`);
  }

  function selectRoom(roomId: string | null) {
    if (!roomId) {
      setSelectedRoomId(null);
      if (selectedFloor) {
        activateLocation({ floorId: selectedFloor.id, roomId: null });
        setPendingScrollTarget("floors");
      }
      return;
    }

    const room = building.rooms.find((candidate) => candidate.id === roomId);
    if (room) {
      revealRoom(room.floorId, room.id);
    }
  }

  function forgetRoom(roomId: string) {
    setSelectedRoomId((current) => (current === roomId ? null : current));
  }

  function navigateToFloor(floorId: string) {
    setSelectedFloorId(floorId);
    setSelectedRoomId(null);
    setExpandedFloorId(floorId);
    activateLocation({ floorId, roomId: null });
    setPendingScrollTarget("floors");
  }

  function navigateToRoom(room: PlacedRoom) {
    selectRoom(room.id);
  }

  function openRoomsForFloor(floorId: string) {
    if (!isAllowed("rooms")) {
      return;
    }
    setActiveStep("rooms");
    if (syncUrl) {
      writeStepUrl(vertical, "rooms", "push");
    }
    setSelectedFloorId(floorId);
    setSelectedRoomId(null);
    setExpandedFloorId(floorId);
    activateLocation({ floorId, roomId: null });
    setPendingScrollTarget("floors");
  }

  function openLayoutForFloor(floorId: string) {
    if (!isAllowed("floors")) {
      return;
    }
    setActiveStep("floors");
    if (syncUrl) {
      writeStepUrl(vertical, "floors", "push");
    }
    setExpandedFloorId(floorId);
    setPendingScrollTarget(`floor-${floorId}`);
  }

  return {
    activeStep,
    goToStep,
    activateStep,
    summaryOpen,
    openSummary,
    closeSummary,
    selectedFloor,
    selectedFloorRooms,
    selectedRoomId: effectiveSelectedRoomId,
    expandedFloorId: effectiveExpandedFloorId,
    toggleFloor,
    focusFloor,
    revealRoom,
    forgetRoom,
    selectRoom,
    navigateToFloor,
    navigateToRoom,
    openRoomsForFloor,
    openLayoutForFloor,
    resetSelection,
  };
}
