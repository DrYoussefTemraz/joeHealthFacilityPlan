import type { Metadata } from "next";

import { FacilitiesExplorer } from "@/components/facilities-explorer";
import { getFacilities } from "@/lib/data";

export const metadata: Metadata = {
  title: "Facilities",
  description:
    "The healthcare facilities in the portfolio, with capacity, condition and capital commitments side by side.",
};

export default async function FacilitiesPage() {
  const facilities = await getFacilities();

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-16">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Facilities
        </h1>
        <p className="mt-4 text-lg leading-8 text-muted-foreground">
          The portfolio on one planning horizon. Each facility plan sets out
          capacity, the zones that carry it, and the capital projects in flight.
          Filter the portfolio or compare sites side by side.
        </p>
      </header>

      <FacilitiesExplorer facilities={facilities} />

      <section className="mt-16 rounded-2xl border border-dashed border-border bg-muted p-6">
        <h2 className="font-semibold">About this data</h2>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          Facility records are read through the async accessors in{" "}
          <code className="rounded bg-background px-1.5 py-0.5 font-mono text-xs">
            src/lib/data.ts
          </code>{" "}
          and stored in Postgres through Prisma. Capacity, condition and capital
          figures are planning references, not a substitute for a current
          facility condition assessment or a signed capital plan.
        </p>
      </section>
    </div>
  );
}
