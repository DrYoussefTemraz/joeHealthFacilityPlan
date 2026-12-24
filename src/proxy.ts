import { NextResponse, type NextRequest } from "next/server";

function notFound() {
  return new NextResponse("Not found", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

export function proxy(request: NextRequest) {
  // The dashboard has no login yet. Keep it closed in production unless it is
  // deliberately opened. Let the admin layout handle the closure so the
  // public root 404 renders instead of a plain proxy response.
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ADMIN_DASHBOARD_OPEN !== "true"
  ) {
    return NextResponse.next();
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

    // /admin/[entity]/[id] is the deepest valid route.
    if (segments.length > 3) {
      return notFound();
    }

    // Unknown entity keys (and create screens a read-only entity does not
    // support) are allowed through to the admin page so its `notFound()`
    // renders the admin-scoped 404 inside the admin shell.
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/admin/:path*",
};
