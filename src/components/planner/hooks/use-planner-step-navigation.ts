"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { BuildingPlan, Floor, PlacedRoom } from "@/lib/types";

import type { PlannerLocation } from "./use-active-planner-location";
import type { PlannerStepId } from "../planner-steps";

type UsePlannerStepNavigationOptions = {
  building: BuildingPlan;
  hydrated: boolean;
  sortedFloors: Floor[];
  activateLocation: (location: PlannerLocation) => void;
};

/**
 * Owns the working location of the step workspace: active step, selected
 * floor and room, expanded layout card, summary drawer and deep-link scrolling.
 * Keeping it out of the render container lets the planner compose small step
 * components instead of carrying navigation state itself.
 */
export function usePlannerStepNavigation({
  building,
  hydrated,
  sortedFloors,
  activateLocation,
}: UsePlannerStepNavigationOptions) {
  const [activeStep, setActiveStep] = useState<PlannerStepId>("site");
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
        setActiveStep("review");
        setPendingScrollTarget("summary");
        return;
      }

      if (hash === "#staffing") {
        setActiveStep("staffing");
        setPendingScrollTarget("planner-workspace");
        return;
      }

      if (hash === "#site-limits") {
        setActiveStep("site");
        setPendingScrollTarget("site-limits");
        return;
      }

      if (hash.startsWith("#room-")) {
        const roomId = hash.slice("#room-".length);
        const room = building.rooms.find(
          (candidate) => candidate.id === roomId,
        );
        if (room) {
          setActiveStep("rooms");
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
  }, [activateLocation, building.rooms, hydrated]);

  function goToStep(step: PlannerStepId) {
    setActiveStep(step);
    setPendingScrollTarget("planner-workspace");
  }

  function activateStep(
    step: PlannerStepId,
    target: string = "planner-workspace",
  ) {
    setActiveStep(step);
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
    setActiveStep("rooms");
    setSelectedFloorId(floorId);
    setSelectedRoomId(null);
    setExpandedFloorId(floorId);
    activateLocation({ floorId, roomId: null });
    setPendingScrollTarget("floors");
  }

  function openLayoutForFloor(floorId: string) {
    setActiveStep("floors");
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
