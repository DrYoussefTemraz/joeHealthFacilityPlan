import { NextResponse, type NextRequest } from "next/server";

import { isAdminEntityKey } from "@/lib/admin/keys";

function notFound() {
  return new NextResponse("Not found", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

export function proxy(request: NextRequest) {
  // The dashboard has no login yet. Keep it closed in production unless it is
  // deliberately opened. The layout repeats this check as defence in depth.
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ADMIN_DASHBOARD_OPEN !== "true"
  ) {
    return notFound();
  }

  const segments = request.nextUrl.pathname.split("/").filter(Boolean);

  // The matcher limits this to /admin paths, so segments[0] is "admin".
  if (segments.length > 1) {
    if (segments[1] === "plans") {
      // /admin/plans, /admin/plans/[id] and /admin/plans/[id]/edit.
      if (segments.length > 4) {
        return notFound();
      }
      if (segments[2] === "new") {
        return notFound();
      }
      if (segments.length === 4 && segments[3] !== "edit") {
        return notFound();
      }
      return NextResponse.next();
    }

    const entityKey = segments[1];

    if (!isAdminEntityKey(entityKey)) {
      return notFound();
    }

    // Review requests are inbox-only; there is no create screen.
    if (entityKey === "review-requests" && segments[2] === "new") {
      return notFound();
    }

    // /admin/[entity]/[id] is the deepest valid route.
    if (segments.length > 3) {
      return notFound();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/admin/:path*",
};
