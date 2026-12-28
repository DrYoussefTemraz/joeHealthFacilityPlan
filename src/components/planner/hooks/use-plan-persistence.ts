"use client";

import { useEffect, useRef, useState } from "react";

import { saveAdminPlanAction } from "@/app/admin/actions/plans";
import {
  completePlannerPlanAction,
  savePlannerPlanAction,
} from "@/app/planner/actions";
import type {
  BuildingPlan,
  PlannerPlanMeta,
  PlannerPlanSaveResult,
  PlannerVertical,
  SavedPlannerPlan,
} from "@/lib/types";

import {
  readStoredBuilding,
  writeStoredBuilding,
} from "../state/building-storage";

export type PlanSaveState =
  | "unsaved"
  | "dirty"
  | "saving"
  | "saved"
  | "error"
  | "conflict";

type PlanConflict = Extract<PlannerPlanSaveResult, { reason: "conflict" }>;

type UsePlanPersistenceOptions = {
  mode: "planner" | "admin";
  vertical: PlannerVertical;
  initialPlan: SavedPlannerPlan | null;
  building: BuildingPlan;
  hydrated: boolean;
  applyBuilding: (building: BuildingPlan) => void;
  /** Guest or unapproved planner: explore and autosave in localStorage only. */
  localOnly?: boolean;
  /** Viewer may read the plan but not save; skips local autosave/hydration. */
  readOnly?: boolean;
  /** localStorage key used when `localOnly` is true. */
  storageKey?: string;
};

function toMeta(plan: SavedPlannerPlan): PlannerPlanMeta {
  return {
    id: plan.id,
    vertical: plan.vertical,
    name: plan.name,
    status: plan.status,
    ownerName: plan.ownerName,
    ownerEmail: plan.ownerEmail,
    adminNotes: plan.adminNotes,
    summary: plan.summary,
    revision: plan.revision,
    lastEditedBy: plan.lastEditedBy,
    completedAt: plan.completedAt,
    createdAt: plan.createdAt,
    updatedAt: plan.updatedAt,
  };
}

function cleanOwnerValue(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export type PlanPersistence = {
  localOnly: boolean;
  meta: PlannerPlanMeta | null;
  saveState: PlanSaveState;
  errorMessage: string | null;
  conflict: PlanConflict | null;
  pdfHref: string | null;
  canDownloadPdf: boolean;
  ownerName: string;
  ownerEmail: string;
  setOwnerName: (value: string) => void;
  setOwnerEmail: (value: string) => void;
  completePlan: () => Promise<boolean>;
  retrySave: () => void;
  loadLatest: () => void;
  saveAsCopy: () => Promise<boolean>;
  importDraft: (draft: BuildingPlan) => Promise<boolean>;
};

const AUTOSAVE_DELAY_MS = 1000;

export function usePlanPersistence({
  mode,
  vertical,
  initialPlan,
  building,
  hydrated,
  applyBuilding,
  localOnly = false,
  readOnly = false,
  storageKey = "",
}: UsePlanPersistenceOptions): PlanPersistence {
  const initialBuilding = initialPlan?.building ?? building;
  const lastSavedSerializedRef = useRef(JSON.stringify(initialBuilding));
  const buildingRef = useRef(building);
  const [localHydrated, setLocalHydrated] = useState(!localOnly || readOnly);
  const localHydratedRef = useRef(!localOnly || readOnly);

  const savedOwnerRef = useRef({
    name: cleanOwnerValue(initialPlan?.ownerName ?? ""),
    email: cleanOwnerValue(initialPlan?.ownerEmail ?? ""),
  });

  const [meta, setMetaState] = useState<PlannerPlanMeta | null>(
    initialPlan ? toMeta(initialPlan) : null,
  );
  const metaRef = useRef<PlannerPlanMeta | null>(meta);
  const [saveState, setSaveState] = useState<PlanSaveState>(
    localOnly || readOnly || initialPlan ? "saved" : "unsaved",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflictState] = useState<PlanConflict | null>(null);
  const conflictRef = useRef<PlanConflict | null>(null);

  const [ownerName, setOwnerNameState] = useState(initialPlan?.ownerName ?? "");
  const [ownerEmail, setOwnerEmailState] = useState(
    initialPlan?.ownerEmail ?? "",
  );
  const ownerNameRef = useRef(ownerName);
  const ownerEmailRef = useRef(ownerEmail);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);
  const pendingRef = useRef(false);

  function setOwnerName(value: string) {
    setOwnerNameState(value);
  }

  function setOwnerEmail(value: string) {
    setOwnerEmailState(value);
  }

  function updateMeta(next: PlannerPlanMeta | null) {
    metaRef.current = next;
    setMetaState(next);
  }

  function clearTimer() {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function ownerDirty(): boolean {
    if (mode !== "planner") {
      return false;
    }

    return (
      cleanOwnerValue(ownerNameRef.current) !== savedOwnerRef.current.name ||
      cleanOwnerValue(ownerEmailRef.current) !== savedOwnerRef.current.email
    );
  }

  function scheduleAutosave(delay = AUTOSAVE_DELAY_MS) {
    if (conflictRef.current) {
      return;
    }

    clearTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void performSaveRef.current("draft");
    }, delay);
  }

  async function performSave(
    kind: "draft" | "complete",
  ): Promise<boolean> {
    if (readOnly) {
      return false;
    }
    if (savingRef.current) {
      pendingRef.current = true;
      return false;
    }

    if (conflictRef.current) {
      return false;
    }

    clearTimer();
    const currentBuilding = buildingRef.current;
    const serialized = JSON.stringify(currentBuilding);

    if (localOnly) {
      if (storageKey) {
        writeStoredBuilding(storageKey, currentBuilding);
      }
      lastSavedSerializedRef.current = serialized;
      savedOwnerRef.current = {
        name: cleanOwnerValue(ownerNameRef.current),
        email: cleanOwnerValue(ownerEmailRef.current),
      };
      setErrorMessage(null);
      setSaveState("saved");
      return true;
    }

    const currentMeta = metaRef.current;
    const submittedOwnerName =
      mode === "planner" ? cleanOwnerValue(ownerNameRef.current) : undefined;
    const submittedOwnerEmail =
      mode === "planner" ? cleanOwnerValue(ownerEmailRef.current) : undefined;

    savingRef.current = true;
    setErrorMessage(null);
    setSaveState("saving");

    let result: PlannerPlanSaveResult;

    try {
      if (mode === "admin") {
        if (!currentMeta?.id) {
          result = {
            ok: false,
            reason: "error",
            message: "The admin plan reference is missing.",
          };
        } else {
          result = await saveAdminPlanAction({
            id: currentMeta.id,
            expectedRevision: currentMeta.revision,
            building: currentBuilding,
          });
        }
      } else {
        const input = {
          planId: currentMeta?.id ?? null,
          expectedRevision: currentMeta?.revision ?? null,
          vertical,
          building: currentBuilding,
          ownerName: submittedOwnerName,
          ownerEmail: submittedOwnerEmail,
        };

        result =
          kind === "complete"
            ? await completePlannerPlanAction(input)
            : await savePlannerPlanAction(input);
      }
    } catch (error) {
      console.error("Failed to save planner plan:", error);
      result = {
        ok: false,
        reason: "error",
        message:
          "The plan could not reach the server. Check your connection and retry.",
      };
    }

    savingRef.current = false;

    if (result.ok) {
      updateMeta(result.plan);
      lastSavedSerializedRef.current = serialized;
      if (mode === "planner") {
        savedOwnerRef.current = {
          name: submittedOwnerName ?? null,
          email: submittedOwnerEmail ?? null,
        };
      }
      conflictRef.current = null;
      setConflictState(null);
      setErrorMessage(null);

      const buildingChanged =
        JSON.stringify(buildingRef.current) !== serialized;
      const pending = pendingRef.current;
      pendingRef.current = false;

      if (buildingChanged || pending || ownerDirty()) {
        setSaveState("dirty");
        scheduleAutosave(400);
      } else {
        setSaveState("saved");
      }

      return true;
    }

    pendingRef.current = false;

    if (result.reason === "conflict") {
      conflictRef.current = result;
      setConflictState(result);
      setSaveState("conflict");
      return false;
    }

    setErrorMessage(result.message);
    setSaveState("error");
    return false;
  }

  const performSaveRef = useRef(performSave);

  useEffect(() => {
    buildingRef.current = building;
    ownerNameRef.current = ownerName;
    ownerEmailRef.current = ownerEmail;
    performSaveRef.current = performSave;
  });

  useEffect(() => {
    if (readOnly || !localOnly || localHydratedRef.current) {
      return;
    }

    const stored = storageKey ? readStoredBuilding(storageKey) : null;
    if (stored) {
      lastSavedSerializedRef.current = JSON.stringify(stored);
      applyBuilding(stored);
    } else {
      lastSavedSerializedRef.current = JSON.stringify(buildingRef.current);
    }
    localHydratedRef.current = true;
    setLocalHydrated(true);
    setSaveState("saved");
    // Restore once per mount; later plan changes are autosaved by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated || readOnly) {
      return;
    }

    if (localOnly && !localHydrated) {
      return;
    }

    const serialized = JSON.stringify(building);
    const changed =
      serialized !== lastSavedSerializedRef.current || ownerDirty();

    if (!changed) {
      return;
    }

    if (conflictRef.current) {
      setSaveState("conflict");
      return;
    }

    if (!savingRef.current) {
      setErrorMessage(null);
      setSaveState("dirty");
      scheduleAutosave();

      return () => {
        clearTimer();
      };
    }

    return undefined;
    // scheduleAutosave and ownerDirty read refs; only the displayed inputs and
    // the building payload should trigger a new autosave.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [building, ownerName, ownerEmail, hydrated, localHydrated, localOnly, readOnly]);

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, []);

  const hasUnsavedChanges =
    saveState === "dirty" ||
    saveState === "saving" ||
    saveState === "error" ||
    saveState === "conflict";

  useEffect(() => {
    if (!hasUnsavedChanges) {
      return;
    }

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  async function completePlan(): Promise<boolean> {
    if (readOnly || localOnly || savingRef.current || conflictRef.current) {
      return false;
    }
    return performSaveRef.current("complete");
  }

  function retrySave() {
    if (conflictRef.current) {
      return;
    }
    void performSaveRef.current("draft");
  }

  function loadLatest() {
    const latest = conflictRef.current?.latest;
    if (!latest) {
      return;
    }

    clearTimer();
    applyBuilding(latest.building);
    updateMeta(toMeta(latest));
    lastSavedSerializedRef.current = JSON.stringify(latest.building);
    if (mode === "planner") {
      savedOwnerRef.current = {
        name: cleanOwnerValue(latest.ownerName ?? ""),
        email: cleanOwnerValue(latest.ownerEmail ?? ""),
      };
      setOwnerNameState(latest.ownerName ?? "");
      setOwnerEmailState(latest.ownerEmail ?? "");
      ownerNameRef.current = latest.ownerName ?? "";
      ownerEmailRef.current = latest.ownerEmail ?? "";
    }
    conflictRef.current = null;
    setConflictState(null);
    setErrorMessage(null);
    setSaveState("saved");
  }

  async function saveAsCopy(): Promise<boolean> {
    const latest = conflictRef.current?.latest;
    const currentMeta = metaRef.current;
    if (localOnly || !latest || !currentMeta || mode !== "planner") {
      return false;
    }

    if (savingRef.current) {
      return false;
    }

    clearTimer();
    const currentBuilding = buildingRef.current;
    const serialized = JSON.stringify(currentBuilding);
    const submittedOwnerName = cleanOwnerValue(ownerNameRef.current);
    const submittedOwnerEmail = cleanOwnerValue(ownerEmailRef.current);
    savingRef.current = true;
    setErrorMessage(null);
    setSaveState("saving");

    let result: PlannerPlanSaveResult;
    try {
      result = await savePlannerPlanAction({
        planId: currentMeta.id,
        expectedRevision: currentMeta.revision,
        vertical,
        building: currentBuilding,
        fork: true,
        ownerName: submittedOwnerName,
        ownerEmail: submittedOwnerEmail,
      });
    } catch (error) {
      console.error("Failed to save planner plan copy:", error);
      result = {
        ok: false,
        reason: "error",
        message:
          "The copy could not reach the server. Check your connection and retry.",
      };
    }

    savingRef.current = false;

    if (result.ok) {
      updateMeta(result.plan);
      lastSavedSerializedRef.current = serialized;
      savedOwnerRef.current = {
        name: submittedOwnerName,
        email: submittedOwnerEmail,
      };
      conflictRef.current = null;
      setConflictState(null);
      setErrorMessage(null);
      setSaveState("saved");
      return true;
    }

    if (result.reason === "conflict") {
      conflictRef.current = result;
      setConflictState(result);
      setSaveState("conflict");
      return false;
    }

    setErrorMessage(result.message);
    setSaveState("error");
    return false;
  }

  async function importDraft(draft: BuildingPlan): Promise<boolean> {
    if (
      localOnly ||
      mode !== "planner" ||
      savingRef.current ||
      conflictRef.current
    ) {
      return false;
    }

    clearTimer();
    const submittedOwnerName = cleanOwnerValue(ownerNameRef.current);
    const submittedOwnerEmail = cleanOwnerValue(ownerEmailRef.current);
    savingRef.current = true;
    setErrorMessage(null);
    setSaveState("saving");

    let result: PlannerPlanSaveResult;
    try {
      result = await savePlannerPlanAction({
        planId: null,
        expectedRevision: null,
        vertical,
        building: draft,
        ownerName: submittedOwnerName,
        ownerEmail: submittedOwnerEmail,
      });
    } catch (error) {
      console.error("Failed to import legacy planner draft:", error);
      result = {
        ok: false,
        reason: "error",
        message:
          "The draft could not reach the server. Check your connection and retry.",
      };
    }

    savingRef.current = false;

    if (result.ok) {
      const serialized = JSON.stringify(draft);
      updateMeta(result.plan);
      lastSavedSerializedRef.current = serialized;
      savedOwnerRef.current = {
        name: submittedOwnerName,
        email: submittedOwnerEmail,
      };
      if (serialized !== JSON.stringify(buildingRef.current)) {
        applyBuilding(draft);
      }
      conflictRef.current = null;
      setConflictState(null);
      setErrorMessage(null);
      setSaveState("saved");
      return true;
    }

    if (result.reason === "conflict") {
      conflictRef.current = result;
      setConflictState(result);
      setSaveState("conflict");
      return false;
    }

    setErrorMessage(result.message);
    setSaveState("error");
    return false;
  }

  const pdfHref = meta?.id
    ? `/api/plans/${encodeURIComponent(meta.id)}/pdf`
    : null;
  const canDownloadPdf = Boolean(meta?.id) && saveState === "saved";

  return {
    localOnly,
    meta,
    saveState,
    errorMessage,
    conflict,
    pdfHref,
    canDownloadPdf,
    ownerName,
    ownerEmail,
    setOwnerName,
    setOwnerEmail,
    completePlan,
    retrySave,
    loadLatest,
    saveAsCopy,
    importDraft,
  };
}
