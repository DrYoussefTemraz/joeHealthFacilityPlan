import { plannerGlossary } from "@/lib/planner-glossary";

import { SummaryCard } from "./summary-card";

export function GlossaryCard() {
  return (
    <SummaryCard title="Planner glossary">
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
          Show definitions
        </summary>
        <dl className="mt-3 space-y-3">
          {Object.entries(plannerGlossary).map(([key, entry]) => (
            <div key={key}>
              <dt className="text-xs font-semibold">{entry.label}</dt>
              <dd className="mt-0.5 text-xs leading-5 text-muted-foreground">
                {entry.definition}
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </SummaryCard>
  );
}
