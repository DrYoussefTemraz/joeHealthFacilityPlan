import Link from "next/link";

import { Logo } from "./logo";
import { DesktopNav, MobileNav } from "./site-nav";
import { ThemeMenu } from "./theme-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:gap-6 sm:px-6">
        <Logo />

        <div className="hidden items-center gap-2 lg:flex">
          <DesktopNav />
          <ThemeMenu />
          <Link
            href="/contact"
            className="inline-flex items-center rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Request a review
          </Link>
        </div>

        <div className="flex items-center gap-1.5 lg:hidden">
          <ThemeMenu />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
