import { prisma } from "@/lib/db";

import type { SetupAsset } from "./types";

/** Assets available to the room setup editor, across both planners. */
export async function loadSetupAssets(): Promise<SetupAsset[]> {
  const rows = await prisma.assetTemplate.findMany({
    select: {
      id: true,
      name: true,
      vertical: true,
      category: true,
      roomCategories: true,
      appliesToAllRooms: true,
    },
    orderBy: [{ vertical: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    vertical: row.vertical,
    category: row.category,
    categoryLabel: row.category,
    roomCategories: row.roomCategories,
    appliesToAllRooms: row.appliesToAllRooms,
  }));
}
