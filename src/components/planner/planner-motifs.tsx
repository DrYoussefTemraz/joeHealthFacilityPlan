import type { PlannerVertical } from "@/lib/types";

type PlannerMotifProps = {
  vertical: PlannerVertical;
  className?: string;
};

/**
 * Quiet inline-SVG motifs that identify each planner. They are decorative and
 * inherit `currentColor`, so the scoped planner theme controls their tone.
 */
export function PlannerMotif({ vertical, className }: PlannerMotifProps) {
  return (
    <svg
      viewBox="0 0 420 240"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
      data-planner-motif={vertical}
    >
      {vertical === "healthcare" ? (
        <g>
          <g strokeWidth={0.6} opacity={0.55}>
            <path d="M24 48h372M24 120h372M24 192h372" />
            <path d="M96 24v192M204 24v192M312 24v192" />
          </g>
          <rect x="272" y="34" width="120" height="120" rx="26" />
          <path d="M332 60v68M298 94h68" strokeWidth={5} />
          <path d="M34 178h98l14-24 22 44 16-28h54" strokeWidth={1.8} />
          <circle cx="160" cy="170" r="4" fill="currentColor" stroke="none" />
        </g>
      ) : null}

      {vertical === "hospitality" ? (
        <g>
          <path d="M40 196h340" />
          <path d="M232 196V112c0-30 20-52 48-52s48 22 48 52v84" />
          <path d="M250 196v-80c0-20 13-35 30-35s30 15 30 35v80" />
          <path d="M150 196v-48c0-16 11-28 26-28s26 12 26 28v48" />
          <path
            d="M84 196v-70c0-22 15-38 34-38s34 16 34 38v70"
            opacity={0.7}
          />
          <path d="M40 74h112" strokeWidth={0.8} />
          <circle cx="336" cy="72" r="16" />
          <path d="M336 56v32M320 72h32" strokeWidth={0.8} />
        </g>
      ) : null}

      {vertical === "universities" ? (
        <g>
          <path d="M222 196h196" />
          <path d="M236 196V106M272 196V106M308 196V106M344 196V106M380 196V106" />
          <path d="M218 102h196M234 94h166M250 84L316 52l66 32H250z" />
          <path d="M240 196h164M222 206h196" />
          <path d="M48 104c22-10 44-10 66 0v70c-22-10-44-10-66 0V104zM114 104c22-10 44-10 66 0v70c-22-10-44-10-66 0V104z" />
          <path
            d="M114 104v70M70 126h28M148 126h28M70 144h28M148 144h28"
            strokeWidth={0.9}
          />
        </g>
      ) : null}
    </svg>
  );
}
