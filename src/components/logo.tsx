import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/cn";

type LogoVariant = "compact" | "full";

const logoAssets: Record<
  LogoVariant,
  {
    light: string;
    dark: string;
    width: number;
    height: number;
    className: string;
  }
> = {
  compact: {
    light: "/joehealthplan-logo-compact.svg",
    dark: "/joehealthplan-logo-compact-dark.svg",
    width: 1100,
    height: 270,
    className: "h-7 min-[360px]:h-8 sm:h-10",
  },
  full: {
    light: "/joehealthplan-logo.svg",
    dark: "/joehealthplan-logo-dark.svg",
    width: 1100,
    height: 300,
    className: "h-16",
  },
};

type LogoProps = {
  variant?: LogoVariant;
};

export function Logo({ variant = "compact" }: LogoProps) {
  const asset = logoAssets[variant];

  return (
    <Link
      href="/"
      aria-label="JoeHealthPlan home"
      className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
    >
      <Image
        src={asset.light}
        alt=""
        width={asset.width}
        height={asset.height}
        priority={variant === "compact"}
        unoptimized
        className={cn(asset.className, "w-auto dark:hidden")}
      />
      <Image
        src={asset.dark}
        alt=""
        aria-hidden="true"
        width={asset.width}
        height={asset.height}
        priority={variant === "compact"}
        unoptimized
        className={cn("hidden w-auto dark:block", asset.className)}
      />
    </Link>
  );
}
