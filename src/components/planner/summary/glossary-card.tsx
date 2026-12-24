import { plannerGlossaryGroups } from "@/lib/planner-glossary";

import { SummaryCard } from "./summary-card";

type GlossaryCardProps = {
  includeInfectionControl?: boolean;
  includeDesignRequirements?: boolean;
};

type GlossaryEntry = {
  label: string;
  definition: string;
};

export function GlossaryCard({
  includeInfectionControl = false,
  includeDesignRequirements = false,
}: GlossaryCardProps) {
  const groups = plannerGlossaryGroups.filter(
    (group) =>
      group.id === "planning" ||
      (group.id === "infection-control" && includeInfectionControl) ||
      (group.id === "design-requirements" && includeDesignRequirements),
  );

  return (
    <SummaryCard title="Planner glossary" icon="book-open">
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Definitions for the labels used in the plan. They do not replace local
        policy or clinical guidance.
      </p>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          Show definitions
        </summary>
        <div className="mt-3 space-y-5">
          {groups.map((group) => (
            <section key={group.id}>
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {group.label}
              </h3>
              <dl className="mt-2 space-y-3">
                {Object.entries(group.entries).map(([key, entry]) => {
                  const glossaryEntry = entry as GlossaryEntry;

                  return (
                    <div key={key}>
                      <dt className="text-xs font-semibold">
                        {glossaryEntry.label}
                      </dt>
                      <dd className="mt-0.5 text-xs leading-5 text-muted-foreground">
                        {glossaryEntry.definition}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </section>
          ))}
        </div>
      </details>
    </SummaryCard>
  );
}
