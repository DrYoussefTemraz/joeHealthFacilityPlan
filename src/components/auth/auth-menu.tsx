import Link from "next/link";
import { connection } from "next/server";

import { signOutAction } from "@/app/auth/actions";
import { Icon } from "@/components/icons";
import { getViewer } from "@/lib/auth/viewer";

/** Header account control, streamed separately so public pages stay static. */
export async function AuthMenu() {
  await connection();
  const viewer = await getViewer();

  if (!viewer) {
    return (
      <Link
        href="/login"
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-background px-2 py-2 text-[13px] font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-3"
      >
        <Icon name="users" className="size-3.5 shrink-0" />
        Sign in
      </Link>
    );
  }

  const label = viewer.name || viewer.email || "Account";
  const accountHref = viewer.status === "active" ? "/account" : "/pending";

  return (
    <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
      <Link
        href={accountHref}
        className="inline-flex max-w-40 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-background px-2 py-2 text-[13px] font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-3"
        title={`Signed in as ${viewer.email}`}
      >
        <span
          aria-hidden="true"
          className="grid size-4 shrink-0 place-items-center rounded-full bg-brand-soft text-[10px] font-bold text-brand"
        >
          {label.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden truncate md:inline">{label}</span>
        <span className="sr-only md:hidden">Account</span>
      </Link>
      <form action={signOutAction}>
        <button
          type="submit"
          title="Sign out"
          className="inline-flex size-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Icon name="arrow-right" className="size-3.5" />
          <span className="sr-only">Sign out</span>
        </button>
      </form>
    </div>
  );
}
