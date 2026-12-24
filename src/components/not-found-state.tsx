import Link from "next/link";

import { Icon } from "./icons";

export type NotFoundAction = {
  href: string;
  label: string;
};

type NotFoundStateProps = {
  eyebrow?: string;
  title: string;
  description: string;
  homeHref: string;
  homeLabel: string;
  links?: NotFoundAction[];
};

const secondaryLinkClassName =
  "inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-3 text-sm font-semibold transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none";

/**
 * Shared branded 404 layout used by the public `app/not-found.tsx` and the
 * admin-scoped `app/admin/not-found.tsx`.
 */
export function NotFoundState({
  eyebrow = "404",
  title,
  description,
  homeHref,
  homeLabel,
  links = [],
}: NotFoundStateProps) {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-20">
      <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-crit" />
        {eyebrow}
      </p>

      <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">
        {title}
      </h1>

      <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
        {description}
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href={homeHref}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
        >
          {homeLabel}
          <Icon name="arrow-right" className="size-4" />
        </Link>

        {links.map((link) => (
          <Link
            key={`${link.href}:${link.label}`}
            href={link.href}
            className={secondaryLinkClassName}
          >
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
