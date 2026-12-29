import { getViewer } from "@/lib/auth/viewer";
import { viewerCan } from "@/lib/auth/roles";
import { getSupportAttachmentById } from "@/lib/data";

function notFound(): Response {
  return new Response("Attachment not found", {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "private, no-store, max-age=0",
      "x-content-type-options": "nosniff",
    },
  });
}

function safeDownloadName(name: string): string {
  const cleaned = name
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\]/g, "_")
    .slice(0, 120);

  return cleaned || "screenshot";
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;

  const viewer = await getViewer();
  if (
    !viewer ||
    viewer.status !== "active" ||
    !viewerCan(viewer, "admin.entity.support-requests.read")
  ) {
    return notFound();
  }

  const row = await getSupportAttachmentById(id);
  if (!row) {
    return notFound();
  }

  const body = new Uint8Array(row.data);

  return new Response(body, {
    status: 200,
    headers: {
      "content-type": row.mimeType,
      "content-length": String(body.byteLength),
      "content-disposition": `inline; filename="${safeDownloadName(row.fileName)}"`,
      "cache-control": "private, no-store, max-age=0",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
      "cross-origin-resource-policy": "same-origin",
    },
  });
}
