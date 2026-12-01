import { formatCurrency, formatEgp } from "@/lib/format";

type PriceProps = {
  className?: string;
};

export function AssetPrice({
  cents,
  className,
}: PriceProps & { cents: number }) {
  return <span className={className}>{formatCurrency(cents)}</span>;
}

export function ServicePrice({
  egp,
  className,
}: PriceProps & { egp: number }) {
  return <span className={className}>{formatEgp(egp)}</span>;
}
