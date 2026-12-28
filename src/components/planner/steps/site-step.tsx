"use client";

import type { SiteSummary } from "@/lib/planner";
import type { PlannerCatalog, SitePlan } from "@/lib/types";

import { SiteSetup } from "../site/site-setup";

type SiteStepProps = {
  site: SitePlan;
  summary: SiteSummary;
  catalog: PlannerCatalog;
  /** Viewer can open the step but not change its values. */
  readOnly?: boolean;
  onChange: (patch: Partial<SitePlan>) => void;
};

/** Step 1: land, Foot Print and the government-allowed floor count. */
export function SiteStep({
  site,
  summary,
  catalog,
  readOnly = false,
  onChange,
}: SiteStepProps) {
  return (
    <div id="site-limits" className="scroll-mt-24">
      <SiteSetup
        site={site}
        summary={summary}
        catalog={catalog}
        readOnly={readOnly}
        onChange={onChange}
      />
    </div>
  );
}
