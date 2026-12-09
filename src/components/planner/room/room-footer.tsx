import { AssetPrice } from "@/components/ui/price";

type RoomFooterProps = {
  assetQuantity: number;
  assetCostCents: number;
};

export function RoomFooter({
  assetQuantity,
  assetCostCents,
}: RoomFooterProps) {
  return (
    <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
      <span>
        {assetQuantity} {assetQuantity === 1 ? "item" : "items"}
      </span>
      <AssetPrice
        cents={assetCostCents}
        className="font-medium text-foreground"
      />
    </div>
  );
}
