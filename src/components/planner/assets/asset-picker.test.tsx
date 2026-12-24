import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AssetPicker } from "@/components/planner/assets/asset-picker";
import {
  getAssetCategoryOrder,
  type RecommendedAssetView,
} from "@/lib/planner";
import type { AssetTemplate } from "@/lib/types";

const assets: AssetTemplate[] = [
  {
    id: "monitor",
    name: "Bedside monitor",
    category: "device",
    description: "Vital signs monitor",
    unitCostCents: 50_000,
    utilities: [],
    roomCategories: "all",
    installation: "wall-mounted",
  },
  {
    id: "bed",
    name: "Hospital bed",
    category: "medical-furniture",
    description: "Electric profiling bed",
    unitCostCents: 250_000,
    utilities: [],
    roomCategories: "all",
    installation: "fixed",
  },
  {
    id: "ultrasound",
    name: " Ultrasound cart",
    category: "equipment",
    description: "Mobile imaging device",
    unitCostCents: 900_000,
    utilities: [],
    roomCategories: "all",
    installation: "mobile",
  },
];

const recommended: RecommendedAssetView[] = [
  { asset: assets[0], quantity: 2 },
  { asset: assets[1], quantity: 1 },
];

function renderPicker(overrides: {
  placedAssetIds?: ReadonlySet<string>;
  items?: RecommendedAssetView[];
} = {}) {
  const onAddAsset = vi.fn();
  const onAddRecommended = vi.fn();
  const onAddRecommendedItem = vi.fn();
  render(
    <AssetPicker
      roomName="Ward 1"
      compatibleAssets={assets}
      assetCategoryOrder={getAssetCategoryOrder("healthcare")}
      placedAssetIds={overrides.placedAssetIds ?? new Set(["bed"])}
      recommended={overrides.items ?? recommended}
      onAddAsset={onAddAsset}
      onAddRecommended={onAddRecommended}
      onAddRecommendedItem={onAddRecommendedItem}
    />,
  );
  return { onAddAsset, onAddRecommended, onAddRecommendedItem };
}

describe("AssetPicker", () => {
  it("offers only missing recommended items and wires setup actions", async () => {
    const user = userEvent.setup();
    const { onAddRecommended, onAddRecommendedItem } = renderPicker();

    expect(screen.getByText("Recommended for this room")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "+ Hospital bed" }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "+ Bedside monitor ×2" }),
    );
    expect(onAddRecommendedItem).toHaveBeenLastCalledWith("monitor", 2);

    await user.click(screen.getByRole("button", { name: "Add full setup" }));
    expect(onAddRecommended).toHaveBeenCalledTimes(1);
  });

  it("hides the recommendation box when all recommended items are placed", () => {
    renderPicker({
      placedAssetIds: new Set(["monitor", "bed"]),
    });
    expect(
      screen.queryByText("Recommended for this room"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add full setup" }),
    ).not.toBeInTheDocument();
  });

  it("filters grouped compatible assets, adds one item and resets the picker", async () => {
    const user = userEvent.setup();
    const { onAddAsset } = renderPicker();

    await user.click(screen.getByText("+ Add item to Ward 1"));

    const search = screen.getByLabelText("Search compatible items");
    const select = screen.getByLabelText("Choose an item");
    const addButton = screen.getByRole("button", { name: "Add to room" });
    expect(addButton).toBeDisabled();
    expect(select).toHaveDisplayValue(/Choose from 3 compatible items/);

    const groups = within(select).getAllByRole("group");
    expect(groups.map((group) => group.getAttribute("label"))).toEqual([
      "Devices",
      "Equipment",
      "Medical furniture",
    ]);

    await user.type(search, "mon");
    expect(select).toHaveDisplayValue(/Choose from 1 compatible items/);
    await user.selectOptions(select, "monitor");
    expect(addButton).toBeEnabled();

    await user.click(addButton);
    expect(onAddAsset).toHaveBeenCalledWith("monitor");
    expect(select).toHaveValue("");
    expect(addButton).toBeDisabled();

    await user.clear(search);
    await user.type(search, "no-such-item");
    expect(select).toHaveDisplayValue("No matching items");
    expect(within(select).getAllByRole("option")).toHaveLength(1);
    expect(addButton).toBeDisabled();
  });

  it("matches the query against asset descriptions case-insensitively", async () => {
    const user = userEvent.setup();
    renderPicker();
    await user.click(screen.getByText("+ Add item to Ward 1"));
    await user.type(screen.getByLabelText("Search compatible items"), "IMAGING");
    expect(
      screen.getByLabelText("Choose an item"),
    ).toHaveDisplayValue(/Choose from 1 compatible items/);
    expect(
      screen.getByRole("option", { name: /Ultrasound cart/ }),
    ).toBeInTheDocument();
  });
});
