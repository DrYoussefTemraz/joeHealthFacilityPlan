import Link from "next/link";

import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const navLinks = [
  { href: "/facilities", label: "Facilities" },
  { href: "/planner", label: "Hospital planner" },
  { href: "/planner/hotels", label: "Hotel planner" },
  { href: "/#roadmap", label: "Roadmap" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-3.5">
        <Logo />

        <div className="order-3 flex w-full items-center gap-3 sm:order-none sm:w-auto">
          <nav aria-label="Main" className="min-w-0 flex-1 sm:flex-none">
            <ul className="flex flex-wrap items-center gap-1 text-sm font-medium">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex rounded-full px-3.5 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <ThemeToggle />
        </div>

        <Link
          href="/contact"
          className="inline-flex items-center rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Request a review
        </Link>
      </div>
    </header>
  );
}
