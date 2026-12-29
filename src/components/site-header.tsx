import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { AuthMenu } from "@/components/auth/auth-menu";
import { Icon } from "@/components/icons";
import { viewerPermissions } from "@/lib/auth/roles";
import { getViewer } from "@/lib/auth/viewer";
import { canAccessRoute } from "@/lib/routes/access";
import { getRouteHref, getSiteNavItems } from "@/lib/routes/registry";

import { Logo } from "./logo";
import { CompactNav, DesktopNav, PlannerNav } from "./site-nav";
import { ThemeMenu } from "./theme-menu";

const plannerNavItems = getSiteNavItems({ group: "planner" });

function AuthMenuFallback() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-8 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-background sm:w-20"
    />
  );
}

function NavFallback() {
  return (
    <>
      <span
        aria-hidden="true"
        className="col-start-2 row-start-1 hidden min-w-0 justify-center px-1 xl:flex"
      >
        <span className="h-9 w-64 rounded-full border border-border/80 bg-card/70" />
      </span>
      <span
        aria-hidden="true"
        className="col-start-4 row-start-1 size-9 shrink-0 rounded-full border border-border bg-card xl:hidden"
      />
    </>
  );
}

/** Streams the permission-filtered navigation without blocking static pages. */
async function NavForViewer() {
  await connection();
  const viewer = await getViewer();
  const permissions = viewerPermissions(viewer);
  const hasPlannerNav = plannerNavItems.some((item) =>
    canAccessRoute(item.routeId, { permissions }),
  );

  return (
    <>
      <div className="col-start-2 row-start-1 hidden min-w-0 justify-center px-1 xl:flex">
        <DesktopNav permissions={permissions} />
      </div>
      <div className="col-start-4 row-start-1 flex shrink-0 items-center xl:hidden">
        <CompactNav permissions={permissions} />
      </div>
      {hasPlannerNav ? (
        <div
          data-planner-secondary-nav
          className="col-span-full row-start-2 hidden h-10 items-center border-t border-border/60 md:flex"
        >
          <PlannerNav permissions={permissions} />
        </div>
      ) : null}
    </>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-xl">
      <div className="mx-auto grid w-full max-w-[88rem] grid-cols-[auto_minmax(0,1fr)_auto_auto] grid-rows-[4.25rem_auto] items-center gap-x-1.5 px-3 min-[360px]:gap-x-2 min-[360px]:px-4 sm:gap-x-3 sm:px-6">
        <div className="col-start-1 row-start-1 shrink-0">
          <Logo />
        </div>

        <Suspense fallback={<NavFallback />}>
          <NavForViewer />
        </Suspense>

        <div className="col-start-3 row-start-1 flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeMenu />
          <Suspense fallback={<AuthMenuFallback />}>
            <AuthMenu />
          </Suspense>
          <Link
            href={getRouteHref("public.contact")}
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-brand px-3.5 py-2 text-[13px] font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background lg:inline-flex"
          >
            <Icon name="mail" className="size-3.5 shrink-0" />
            Request a review
          </Link>
        </div>
      </div>
    </header>
  );
}
