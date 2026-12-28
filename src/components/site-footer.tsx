import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { viewerPermissions } from "@/lib/auth/roles";
import { getViewer } from "@/lib/auth/viewer";
import { getContactDetails } from "@/lib/data";
import { canAccessRoute } from "@/lib/routes/access";
import { getSiteNavItems } from "@/lib/routes/registry";
import type { IconName } from "@/lib/types";

import { Icon } from "./icons";
import { Logo } from "./logo";

const exploreLinks: Array<{
  routeId: string;
  href: string;
  label: string;
  icon: IconName;
}> = getSiteNavItems({ footer: true }).map((item) => ({
  routeId: item.routeId,
  href: item.href,
  label: item.label,
  icon: item.icon ?? "arrow-right",
}));

/**
 * Hard-coded on purpose. With `cacheComponents` enabled (see next.config.ts),
 * synchronous IO such as `new Date()` throws during prerendering, so the
 * copyright year cannot be computed at render time.
 */
const COPYRIGHT_YEAR = 2026;

function ExploreList({ permissions }: { permissions: string[] }) {
  const visibleLinks = exploreLinks.filter((link) =>
    canAccessRoute(link.routeId, { permissions }),
  );

  return (
    <ul className="mt-4 space-y-2.5 text-sm">
      {visibleLinks.map((link) => (
        <li key={link.routeId}>
          <Link
            href={link.href}
            className="group inline-flex items-center gap-2 rounded-sm text-muted-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Icon name={link.icon} className="size-4 shrink-0 text-brand" />
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Streams viewer-filtered footer links without blocking static pages. */
async function FooterExploreLinks() {
  await connection();
  const viewer = await getViewer();
  return <ExploreList permissions={viewerPermissions(viewer)} />;
}

export async function SiteFooter() {
  const contactDetails = await getContactDetails();

  return (
    <footer className="mt-20 border-t border-border bg-muted">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-4">
          <Logo variant="full" />
          <p className="max-w-xs text-sm leading-6 text-muted-foreground">
            Master planning and capital programs for healthcare facilities, from
            first concept through to commissioning.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold">Explore</h2>
          <Suspense fallback={<ExploreList permissions={[]} />}>
            <FooterExploreLinks />
          </Suspense>
        </div>

        <div>
          <h2 className="text-sm font-semibold">Planning office</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            {contactDetails.map((detail) => (
              <li key={detail.label} className="flex items-start gap-2.5">
                <Icon
                  name={detail.icon}
                  className="mt-0.5 size-4 shrink-0 text-brand"
                />
                <span>{detail.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {COPYRIGHT_YEAR} JoeHealthPlan. All rights reserved.</p>
          <p>
            Planning references with sample facility data. No real capital
            program, budget or approval is represented here.
          </p>
        </div>
      </div>
    </footer>
  );
}
