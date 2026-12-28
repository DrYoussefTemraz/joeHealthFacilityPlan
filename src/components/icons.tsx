import type { ReactNode } from "react";

import type { IconName } from "@/lib/types";

type IconProps = {
  name: IconName;
  className?: string;
};

const paths: Record<IconName, ReactNode> = {
  building: (
    <>
      <path d="M4 21V6.5a2 2 0 012-2h6a2 2 0 012 2V21" />
      <path d="M14 21V11.5a2 2 0 012-2h2a2 2 0 012 2V21" />
      <path d="M2.5 21h19" />
      <path d="M7.5 8h3M7.5 11.5h3M7.5 15h3M17 13.5h1M17 16.5h1" />
    </>
  ),
  bed: (
    <>
      <path d="M2.5 19v-9.5" />
      <path d="M2.5 13h13a4.5 4.5 0 014.5 4.5V19" />
      <path d="M2.5 19h19" />
      <path d="M6.5 13V9.5A1.5 1.5 0 018 8h3.5a1.5 1.5 0 011.5 1.5V13" />
    </>
  ),
  blueprint: (
    <>
      <rect x="2.5" y="4" width="19" height="16" rx="2" />
      <path d="M2.5 9.5h7M9.5 4v5.5M14 9.5h7.5M14 9.5V20M9.5 14h4.5" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </>
  ),
  gauge: (
    <>
      <path d="M3.5 17.5a8.5 8.5 0 1117 0" />
      <path d="M12 17.5l4-5.5" />
      <circle cx="12" cy="17.5" r="1.3" />
    </>
  ),
  budget: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6.5 9.5v5M17.5 9.5v5" />
    </>
  ),
  clipboard: (
    <>
      <path d="M9 4.5H7.5a2 2 0 00-2 2v13a2 2 0 002 2h9a2 2 0 002-2v-13a2 2 0 00-2-2H15" />
      <rect x="9" y="2.5" width="6" height="4" rx="1.5" />
      <path d="M9 14l2 2 4-4.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10.4c0 5.6-8 11.6-8 11.6s-8-6-8-11.6a8 8 0 1116 0z" />
      <circle cx="12" cy="10" r="2.8" />
    </>
  ),
  phone: (
    <path d="M21.5 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 011.6 4.2 2 2 0 013.6 2h3a2 2 0 012 1.7c.1.9.3 1.8.6 2.6a2 2 0 01-.5 2.1L7.6 9.5a16 16 0 006 6l1.1-1.1a2 2 0 012.1-.5c.8.3 1.7.5 2.6.6a2 2 0 011.7 2z" />
  ),
  mail: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M3 7.5l9 6 9-6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  check: <path d="M20 6L9 17l-5-5" />,
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V13" />
      <path d="M12 16.5h.01" />
    </>
  ),
  refresh: (
    <>
      <path d="M3 12a9 9 0 0115-6.7L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 01-15 6.7L3 16" />
      <path d="M3 21v-5h5" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41" />
    </>
  ),
  moon: <path d="M20.5 14.5A8.5 8.5 0 019.5 3.5a8.5 8.5 0 1011 11z" />,
  monitor: (
    <>
      <rect x="2.5" y="3.5" width="19" height="13" rx="2" />
      <path d="M8.5 20.5h7M12 16.5v4" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  "chevron-down": <path d="M6 9l6 6 6-6" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </>
  ),
  "arrow-right": <path d="M4.5 12h15M13.5 6l6 6-6 6" />,
  hospital: (
    <>
      <path d="M4 21V6a2 2 0 012-2h12a2 2 0 012 2v15" />
      <path d="M2.5 21h19" />
      <path d="M12 7.5v5M9.5 10h5" />
      <path d="M9 21v-4h6v4" />
    </>
  ),
  hotel: (
    <>
      <path d="M3 21V8l9-5 9 5v13" />
      <path d="M2.5 21h19" />
      <path d="M7 21v-5h10v5" />
      <path d="M8 9.5h1M12 9.5h1M16 9.5h1M8 12.5h1M12 12.5h1M16 12.5h1" />
    </>
  ),
  university: (
    <>
      <path d="M2.5 9.5L12 4l9.5 5.5L12 15 2.5 9.5z" />
      <path d="M6 12v4.5c0 1.7 2.7 3 6 3s6-1.3 6-3V12" />
      <path d="M21.5 9.5V15" />
    </>
  ),
  heart: (
    <path d="M20.5 8.5c0 4.5-8.5 10.5-8.5 10.5S3.5 13 3.5 8.5a4.5 4.5 0 018.5-2 4.5 4.5 0 018.5 2z" />
  ),
  "heart-pulse": (
    <>
      <path d="M20.5 8.5c0 4.5-8.5 10.5-8.5 10.5S3.5 13 3.5 8.5a4.5 4.5 0 018.5-2 4.5 4.5 0 018.5 2z" />
      <path d="M7 12h3l1.5-2.5 2 4 1.5-1.5h2" />
    </>
  ),
  stethoscope: (
    <>
      <path d="M5 3v6a5 5 0 0010 0V3" />
      <path d="M5 5h2M13 5h2" />
      <path d="M10 14v2a4 4 0 008 0v-1" />
      <circle cx="18" cy="12" r="2" />
    </>
  ),
  pill: (
    <>
      <path d="M10.5 20.5a5 5 0 01-7-7l10-10a5 5 0 017 7l-10 10z" />
      <path d="M8.5 8.5l7 7" />
    </>
  ),
  droplet: (
    <path d="M12 2.7S5.5 9.4 5.5 14a6.5 6.5 0 0013 0C18.5 9.4 12 2.7 12 2.7z" />
  ),
  scan: (
    <>
      <path d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  scalpel: (
    <>
      <path d="M4 20l4.5-1.5L20 7a2.5 2.5 0 00-3.5-3.5L5 15l-1 5z" />
      <path d="M14.5 5.5l4 4" />
    </>
  ),
  siren: (
    <>
      <path d="M6 17v-4a6 6 0 0112 0v4" />
      <path d="M4 17h16v3H4z" />
      <path d="M12 3v2M4.5 6L6 7.5M19.5 6L18 7.5" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z" />
      <path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" />
    </>
  ),
  microscope: (
    <>
      <path d="M9 3l3 3-4 4-3-3 4-4z" />
      <path d="M11.5 5.5l4 4" />
      <path d="M6 20h12" />
      <path d="M8 20a7 7 0 014-6" />
      <path d="M12 14a4 4 0 014-4" />
    </>
  ),
  "graduation-cap": (
    <>
      <path d="M2.5 9.5L12 4l9.5 5.5L12 15 2.5 9.5z" />
      <path d="M6 12v4.5c0 1.7 2.7 3 6 3s6-1.3 6-3V12" />
      <path d="M21.5 9.5V15" />
    </>
  ),
  "book-open": (
    <>
      <path d="M12 6.5C10.5 5 8.2 4.5 4 4.5v13c4.2 0 6.5.5 8 2 1.5-1.5 3.8-2 8-2v-13c-4.2 0-6.5.5-8 2z" />
      <path d="M12 6.5v13" />
    </>
  ),
  code: (
    <>
      <path d="M8 8l-4 4 4 4M16 8l4 4-4 4" />
      <path d="M13.5 5l-3 14" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2M3 12h18" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9z" />
      <path d="M10 21h4" />
    </>
  ),
  utensils: (
    <>
      <path d="M6 3v5a2 2 0 004 0V3M8 8v13" />
      <path d="M16 3c2 2 2 5 0 7v11" />
    </>
  ),
  "chef-hat": (
    <>
      <path d="M7 13a4 4 0 01-1-7.9A5 5 0 0115.8 5 4 4 0 0118 13" />
      <path d="M7 13h11v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6z" />
      <path d="M7 16.5h11" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8" />
    </>
  ),
  leaf: (
    <>
      <path d="M20 4c-9 0-14 4.5-14 10a5 5 0 005 5c5.5 0 9-5 9-15z" />
      <path d="M4 20c2-5 5-8 10-10" />
    </>
  ),
  car: (
    <>
      <path d="M3.5 16.5v-4l2-5h13l2 5v4" />
      <path d="M4 12.5h16" />
      <path d="M2.5 16.5h19" />
      <path d="M6.5 16.5v2M17.5 16.5v2" />
    </>
  ),
  tree: (
    <>
      <path d="M12 21v-6" />
      <path d="M12 3l5 7h-3l3 5H7l3-5H7l5-7z" />
    </>
  ),
  package: (
    <>
      <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" />
      <path d="M3 8l9 5 9-5M12 13v8M7.5 5.5l9 5" />
    </>
  ),
  wrench: (
    <path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-3 3-2.3-2.3 3-3z" />
  ),
  chair: (
    <>
      <path d="M7 11V5a2 2 0 012-2h6a2 2 0 012 2v6" />
      <path d="M5 11a2 2 0 00-2 2v3h18v-3a2 2 0 00-2-2H5z" />
      <path d="M6 16v4M18 16v4" />
    </>
  ),
  sofa: (
    <>
      <path d="M4 12V8a2 2 0 012-2h12a2 2 0 012 2v4" />
      <rect x="2.5" y="12" width="19" height="5" rx="2" />
      <path d="M5 17v3M19 17v3" />
    </>
  ),
  tablet: (
    <>
      <rect x="5" y="2.5" width="14" height="19" rx="2" />
      <path d="M11 18.5h2" />
    </>
  ),
  box: (
    <>
      <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" />
      <path d="M3 8l9 5 9-5M12 13v8M8 5.5l9 5" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.2a1.7 1.7 0 00-1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.2a1.7 1.7 0 001.5-1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3h.1a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.2a1.7 1.7 0 001 1.5h.1a1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9v.1a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.2a1.7 1.7 0 00-1.5 1z" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3l9 5-9 5-9-5 9-5z" />
      <path d="M3 12l9 5 9-5M3 16l9 5 9-5" />
    </>
  ),
  door: (
    <>
      <path d="M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16" />
      <path d="M3 21h18" />
      <path d="M15 12h.01" />
    </>
  ),
  accessibility: (
    <>
      <circle cx="12" cy="4.5" r="2" />
      <path d="M12 8v4h4l2 6" />
      <path d="M12 12H8l-1 5a4.5 4.5 0 008.5 2" />
    </>
  ),
  bath: (
    <>
      <path d="M4 12h16v3a4 4 0 01-4 4H8a4 4 0 01-4-4v-3z" />
      <path d="M6 12V5a2 2 0 012-2h1M4 19l-1 2M20 19l1 2" />
    </>
  ),
  list: (
    <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
  ),
  flow: (
    <>
      <rect x="2.5" y="3.5" width="6" height="4" rx="1" />
      <rect x="15.5" y="3.5" width="6" height="4" rx="1" />
      <rect x="9" y="16.5" width="6" height="4" rx="1" />
      <path d="M5.5 7.5v3a2 2 0 002 2h9a2 2 0 002-2v-3M12 12.5v4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l8 3v6c0 4.5-3.3 7.8-8 9-4.7-1.2-8-4.5-8-9V6l8-3z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" />
      <circle cx="12" cy="12" r="2.75" />
    </>
  ),
  map: (
    <>
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" />
      <path d="M9 4v14M15 6v14" />
    </>
  ),
  presentation: (
    <>
      <path d="M3 4h18v11H3V4z" />
      <path d="M12 15v5M8 20h8" />
      <path d="M8 11l3-3 2 2 3-4" />
    </>
  ),
  shirt: (
    <>
      <path d="M8 3l4 2 4-2 4 4-3 2v10H7V9L4 7l4-4z" />
      <path d="M9 4.5c.8 1 1.8 1.5 3 1.5s2.2-.5 3-1.5" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V4M4 20h16" />
      <path d="M8 16v-4M12 16V8M16 16v-6" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12M7.5 10.5L12 15l4.5-4.5" />
      <path d="M4 19.5h16" />
    </>
  ),
  save: (
    <>
      <path d="M5 3h11l3 3v13a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" />
      <path d="M7 3v6h8V3M7 21v-7h10v7" />
    </>
  ),
  "file-text": (
    <>
      <path d="M6 2.5h8l4 4V21a1.5 1.5 0 01-1.5 1.5h-10A1.5 1.5 0 015 21V4a1.5 1.5 0 011-1.5z" />
      <path d="M14 2.5V7h4M8.5 12h7M8.5 16h7M8.5 8h3" />
    </>
  ),
};

export function Icon({ name, className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
