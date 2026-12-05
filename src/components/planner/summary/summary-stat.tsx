import type { ReactNode } from "react";

type SummaryStatProps = {
  label: ReactNode;
  value: string | number;
};

export function SummaryStat({ label, value }: SummaryStatProps) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-lg font-semibold">{value}</dd>
    </div>
  );
}
