import Link from "next/link";
import { Suspense } from "react";

import { AuthMenu } from "@/components/auth/auth-menu";
import { Icon } from "@/components/icons";
import { getRouteHref } from "@/lib/routes/registry";

import { Logo } from "./logo";
import { CompactNav, DesktopNav } from "./site-nav";
import { ThemeMenu } from "./theme-menu";

function AuthMenuFallback() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-8 w-20 shrink-0 items-center justify-center rounded-full border border-border bg-background"
    />
  );
}

function DesktopNavFallback() {
  return (
    <span
      aria-hidden="true"
      className="h-9 w-96 rounded-full border border-border/80 bg-card/70"
    />
  );
}

function CompactNavFallback() {
  return (
    <span
      aria-hidden="true"
      className="my-2 h-7 w-72 max-w-full rounded-full border border-border/80 bg-card/70"
    />
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[88rem] flex-col px-4 sm:px-6">
        <div className="flex h-[4.25rem] items-center justify-between gap-3">
          <div className="shrink-0">
            <Logo />
          </div>

          <div className="hidden min-w-0 flex-1 justify-center px-4 xl:flex">
            <Suspense fallback={<DesktopNavFallback />}>
              <DesktopNav />
            </Suspense>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeMenu />
            <Suspense fallback={<AuthMenuFallback />}>
              <AuthMenu />
            </Suspense>
            <Link
              href={getRouteHref("public.contact")}
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-brand px-3.5 py-2 text-[13px] font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:inline-flex"
            >
              <Icon name="mail" className="size-3.5 shrink-0" />
              Request a review
            </Link>
          </div>
        </div>

        <div className="h-11 border-t border-border/60 xl:hidden">
          <Suspense fallback={<CompactNavFallback />}>
            <CompactNav />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
