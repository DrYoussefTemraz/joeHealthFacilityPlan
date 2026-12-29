import { groupedFaqItems } from "@/lib/planning-faq";
import type { FaqItem } from "@/lib/types";

export function SupportFaq({ items }: { items: FaqItem[] }) {
  const groups = groupedFaqItems(items);

  return (
    <section aria-labelledby="support-faq-heading">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">
          Planning process FAQ
        </p>
        <h2
          id="support-faq-heading"
          className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          Quick answers about planning in JoeHealthPlan
        </h2>
        <p className="mt-3 text-base leading-7 text-muted-foreground">
          Short answers to common questions across the planning steps. Ask a
          question below if your case is not covered.
        </p>
      </div>

      {groups.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-border bg-card px-5 py-6 text-sm text-muted-foreground">
          No FAQ items are published right now. Send a support request and the
          team will help directly.
        </p>
      ) : (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
          {groups.map((group) => (
            <div
              key={group.category}
              className="rounded-2xl border border-border bg-card p-5"
            >
              <h3 className="text-sm font-semibold text-foreground">
                {group.category}
              </h3>
              <div className="mt-3 divide-y divide-border">
                {group.items.map((item) => (
                  <details key={item.id} className="group py-3 first:pt-0 last:pb-0">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-3 rounded-md text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
                      <span>{item.question}</span>
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-border text-xs text-muted-foreground transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
