import type { Metadata } from "next";
import Link from "next/link";

import { Icon } from "@/components/icons";
import { SupportFaq } from "@/components/support-faq";
import { SupportForm } from "@/components/support-form";
import { getFaqItems } from "@/lib/data";
import { getRouteHref } from "@/lib/routes/registry";

export const metadata: Metadata = {
  title: "Technical support",
  description:
    "Request a planner service addition or data edit, ask how a planning step works or report an unexpected result in JoeHealthPlan.",
};

const handlingSteps = [
  {
    title: "Send the request",
    description:
      "Tell us the planner, the exact service or room, and what you need. Add up to two optional screenshots.",
  },
  {
    title: "The admin team reviews it",
    description:
      "Every request is discussed and triaged. We may reply by email for clarification.",
  },
  {
    title: "Approved changes are applied",
    description:
      "If approved, the change is made in the admin dashboard and database. Submitting a request does not edit planner data automatically.",
  },
];

export default async function SupportPage() {
  const faqItems = await getFaqItems();

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-16">
      <header className="max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Technical support
        </h1>
        <p className="mt-4 text-lg leading-8 text-muted-foreground">
          Request a planner service addition or data edit, ask how a planning
          step works, or report something that did not behave as expected.
        </p>
      </header>

      <div className="mt-12 grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <SupportForm />

        <aside
          aria-label="How support requests are handled"
          className="space-y-6"
        >
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-base font-semibold text-foreground">
              How requests are handled
            </h2>
            <ol className="mt-4 space-y-4">
              {handlingSteps.map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {step.title}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-base font-semibold text-foreground">
              Planning a new facility?
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              For new sites, expansions, capital budgets or approvals, contact
              the planning office instead.
            </p>
            <Link
              href={getRouteHref("public.contact")}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Contact the planning office
              <Icon name="arrow-right" className="size-4" />
            </Link>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-base font-semibold text-foreground">
              Account and access
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Planner access is granted per vertical and per step by a super
              admin. Choose “Account, sign-in or permissions” in the form and
              describe what you need to open or edit.
            </p>
          </section>
        </aside>
      </div>

      <div className="mt-16">
        <SupportFaq items={faqItems} />
      </div>
    </div>
  );
}
