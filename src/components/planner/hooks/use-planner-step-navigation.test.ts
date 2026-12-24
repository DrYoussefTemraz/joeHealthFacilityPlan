import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePlannerStepNavigation } from "@/components/planner/hooks/use-planner-step-navigation";
import { makeBuildingPlan, makeFloor, makeRoom } from "../../../../tests/factories/planner";

function setLocation(path: string) {
  window.history.replaceState(null, "", path);
}

describe("usePlannerStepNavigation URL sync", () => {
  beforeEach(() => {
    setLocation("/planner/hospitals");
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => undefined);
  });

  it("uses the deep-linked step and pushes section URLs when the step changes", () => {
    const building = makeBuildingPlan({
      floors: [makeFloor()],
      rooms: [],
    });
    const activateLocation = vi.fn();
    const { result } = renderHook(() =>
      usePlannerStepNavigation({
        vertical: "healthcare",
        initialStep: "rooms",
        building,
        hydrated: true,
        sortedFloors: building.floors,
        activateLocation,
      }),
    );

    expect(result.current.activeStep).toBe("rooms");
    expect(window.location.pathname).toBe("/planner/hospitals");

    act(() => result.current.goToStep("staffing"));
    expect(result.current.activeStep).toBe("staffing");
    expect(window.location.pathname).toBe("/planner/hospitals/staffing");

    act(() => result.current.goToStep("floors"));
    expect(result.current.activeStep).toBe("floors");
    expect(window.location.pathname).toBe("/planner/hospitals/floors");

    act(() => result.current.openRoomsForFloor("floor-ground"));
    expect(result.current.activeStep).toBe("rooms");
    expect(window.location.pathname).toBe("/planner/hospitals/rooms");

    act(() => result.current.openLayoutForFloor("floor-ground"));
    expect(result.current.activeStep).toBe("floors");
    expect(window.location.pathname).toBe("/planner/hospitals/floors");
  });

  it("synchronises the active step with browser back/forward navigation", () => {
    const building = makeBuildingPlan({ floors: [makeFloor()] });
    const { result } = renderHook(() =>
      usePlannerStepNavigation({
        vertical: "hospitality",
        building,
        hydrated: true,
        sortedFloors: building.floors,
        activateLocation: vi.fn(),
      }),
    );

    expect(result.current.activeStep).toBe("site");

    act(() => {
      setLocation("/planner/hotels/review");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current.activeStep).toBe("review");

    act(() => {
      setLocation("/planner/hotels");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current.activeStep).toBe("site");
  });

  it("maps legacy hash deep links onto section URLs", () => {
    const building = makeBuildingPlan({
      floors: [makeFloor()],
      rooms: [makeRoom({ id: "room-1", floorId: "floor-ground" })],
    });
    const activateLocation = vi.fn();
    const { result } = renderHook(() =>
      usePlannerStepNavigation({
        vertical: "healthcare",
        building,
        hydrated: true,
        sortedFloors: building.floors,
        activateLocation,
      }),
    );

    act(() => {
      setLocation("/planner/hospitals/fitout#summary");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(result.current.activeStep).toBe("review");
    expect(`${window.location.pathname}${window.location.hash}`).toBe(
      "/planner/hospitals/review#summary",
    );

    act(() => {
      setLocation("/planner/hospitals/review#room-room-1");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(result.current.activeStep).toBe("rooms");
    expect(result.current.selectedRoomId).toBe("room-1");
    expect(`${window.location.pathname}${window.location.hash}`).toBe(
      "/planner/hospitals/rooms#room-room-1",
    );
    expect(activateLocation).toHaveBeenCalledWith({
      floorId: "floor-ground",
      roomId: "room-1",
    });
  });

  it("leaves admin editor URLs untouched", () => {
    setLocation("/admin/plans/plan-1/edit");
    const building = makeBuildingPlan({ floors: [makeFloor()] });
    const { result } = renderHook(() =>
      usePlannerStepNavigation({
        vertical: "healthcare",
        syncUrl: false,
        building,
        hydrated: true,
        sortedFloors: building.floors,
        activateLocation: vi.fn(),
      }),
    );

    act(() => result.current.goToStep("fitout"));
    expect(result.current.activeStep).toBe("fitout");
    expect(window.location.pathname).toBe("/admin/plans/plan-1/edit");
  });
});
