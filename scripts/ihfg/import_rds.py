#!/usr/bin/env python3
"""One-off iHFG Room Data Sheet importer.

Fetches the public iHFG Standard Components pages, extracts room-specific
requirements for the JoeHealthPlan hospital room templates and writes the
reference CSVs consumed by prisma/seed.ts.

The generated CSVs are committed. This script is not used by the app build.
Python 3 + lxml are required when refreshing the data.
"""

from __future__ import annotations

import csv
import hashlib
import json
import re
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

from lxml import html

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "prisma" / "data"
ROOMS_FILE = ROOT / "src" / "lib" / "planner-data" / "rooms.ts"
CACHE_DIR = ROOT / "scripts" / "ihfg" / ".cache"
BASE_URL = "https://www.healthfacilityguidelines.com"
VERIFIED_ON = "2026-12-09"
SOURCE_YEAR = 2025
SSL_CONTEXT = ssl._create_unverified_context()
FETCH_DELAY_SECONDS = 4.0

# app room template id -> iHFG standard component code.
# `None` means no defensible room-level RDS match; the room receives general
# requirements only and falls back to the template area target.
ROOM_MAP: dict[str, str | None] = {
    "med-surg-patient-room": "1BR-ST-18-I",
    "med-surg-double-room": "2BR-ST-30-I",
    "isolation-negative-pressure": "1BR-IS-N-28-I",
    "protective-isolation-room": "1BR-IS-P-28-I",
    "bariatric-patient-room": "1BR-BA-30-I",
    "behavioral-health-room": "1BR-MH-20-I",
    "palliative-care-room": "1BR-LG-30-I",
    "step-down-room": "1BR-HDU-20-I",
    "long-term-care-room": "1BR-ST-18-I",
    "icu-bay": "PBC-24-I",
    "ccu-bay": "1BR-CCU-30-I",
    "nicu-bay": "NBICU-I",
    "picu-room": "PBC-20-I",
    "trauma-icu-bay": "PBC-24-I",
    "burn-unit-room": "PBC-24-I",
    "high-dependency-unit": "PB-HDU-24-I",
    "isolation-icu-room": "1BR-ICU-IS-N-25-I",
    "ldr-room": "BIRM-I",
    "postpartum-room": "1BR-ST-18-I",
    "antepartum-room": "1BR-ST-18-I",
    "well-baby-nursery": "NBGC-I",
    "pediatric-patient-room": "1BR-PAED-22-I",
    "pediatric-play-room": "PLAP-20-I",
    "lactation-room": "PAR-I",
    "operating-room": "OR-GN-60-I",
    "hybrid-or": "OR-HY-VS-80-I",
    "cardiac-cath-lab": "CLAB-60-I",
    "interventional-radiology": "ANPR-60-I",
    "endoscopy-suite": "ENDP-42-I",
    "minor-procedure-room": "PROC-25-I",
    "pre-op-holding": "PBTR-H-10-I",
    "pacu-bay": "PBTR-RS1-12-I",
    "phase-2-recovery": "PBTR-RS2-12-I",
    "sterile-core": "STSS-30-I",
    "anesthesia-workroom": "ANWM-I",
    "cast-room": "PLST-16-I",
    "ed-exam-bay": "PBTR-NA-12-I",
    "trauma-resus-bay": "PBTR-R-I",
    "ed-triage": "CUB-TRI-I",
    "behavioral-crisis-room": "SECL-I",
    "ed-decontamination": "SHDEC-I",
    "ambulance-bay": "AMBTR-I",
    "fast-track-bay": "PBTR-NA-12-I",
    "mri-suite": "MRI-42-I",
    "ct-suite": "CTPR-I",
    "xray-room": "GENXR-36-I",
    "ultrasound-room": "ULTR-I",
    "mammography-room": "MAMMO-I",
    "nuclear-medicine-room": "GCAM-I",
    "pet-ct-suite": "PET-CT-I",
    "fluoroscopy-room": "FLUO-I",
    "echo-stress-lab": "ECHO-I",
    "bone-density-room": "BODEN-I",
    "radiation-therapy-vault": "RAD-BUNK-I",
    "neurodiagnostics-room": "EEG-I",
    "pulmonary-function-lab": None,
    "sleep-lab": "OBS-I",
    "clinical-chemistry-lab": "PTHLB-MOD-I",
    "hematology-lab": "PTHLB-MOD-I",
    "microbiology-lab": "PTHLB-MOD-I",
    "blood-bank": "BLST-I",
    "histology-lab": "PTHLB-MOD-I",
    "cytology-lab": "PTHLB-MOD-I",
    "phlebotomy-room": "BLDC-9-I",
    "point-of-care-testing": "BPATH-3-I",
    "autopsy-suite": "MOR-AU-I",
    "main-pharmacy": "ASPR-30-I",
    "iv-cleanroom": "PREP-IV-I",
    "chemo-compounding": "PREP-CYT-I",
    "satellite-pharmacy": "PHA-CO-I",
    "medication-room": "MEDR-10-I",
    "drug-storage": "STDR-10-I",
    "cssd-decontamination": "ECL-14-I",
    "cssd-assembly": "ASSCO-I",
    "sterilizer-room": "FST-2-I",
    "sterile-storage": "STSS-30-I",
    "scope-reprocessing": "ECL-12-I",
    "dialysis-bay": "TRMT-RD-I",
    "home-dialysis-training": "TRMT-RD-I",
    "infusion-chemo-bay": "TRMT-CHE-I",
    "apheresis-room": "TRMT-18-I",
    "pt-gym": "GYAH-60-I",
    "ot-room": "OCT-50-I",
    "speech-therapy-room": "CONS-16-I",
    "hydrotherapy-pool": "HYDP-75-I",
    "gait-lab": "GAIT-I",
    "exam-room": "CONS-I",
    "consultation-room": "CONS-16-I",
    "telehealth-room": "CONS-16-I",
    "immunization-room": "TRMT-14-I",
    "audiology-booth": "AUDIO-I",
    "ophthalmology-exam-room": "CONS-OPT-I",
    "dental-operatory": "DENSR-16-I",
    "wound-care-room": "TRMT-18-I",
    "minor-surgery-room": "PROC-25-I",
    "nurses-station": "SSTN-20-I",
    "main-reception": "WAIT-50-I",
    "clean-utility": "CLUR-12-I",
    "soiled-utility": "DTUR-12-I",
    "equipment-storage": "STEQ-25-I",
    "biomedical-workshop": "WS-BM-20-I",
    "linen-room": "STLN-4-I",
    "dietary-kitchen": None,
    "laundry-room": "LAUN-HO-I",
    "waste-holding": "WACO-I",
    "materials-management": "STBK-40-I",
    "central-monitoring": "SSTN-20-I",
    "patient-transport": "BCL-18-I",
    "staff-break-room": "SRM-25-I",
    "on-call-room": "OVBR-10-I",
    "staff-locker-room": "CHST-25-I",
    "meeting-room": "MEET-L-25-I",
    "private-office": "OFF-S12-I",
    "open-office": "OFF-4P-I",
    "medical-records": "CLREC-I",
    "it-server-room": "COMM-S-I",
    "security-office": "SECR-14-I",
    "education-room": "MEET-L-35-I",
    "mechanical-plant": None,
    "electrical-room": None,
    "generator-room": None,
    "medical-gas-storage": "STGB-F-I",
    "medical-vacuum-room": None,
    "boiler-room": None,
    "chiller-plant": None,
    "ahu-room": None,
    "water-treatment-room": "WTPL-I",
    "ups-room": None,
    "telecom-room": "COMM-12-I",
    "fire-pump-room": None,
    "oxygen-bulk-storage": None,
    "compressed-air-plant": None,
    "pneumatic-tube-room": "BPTS-I",
}

# The iHFG neonatal RDS area is briefed for one baby. Keep the generated
# requirement wording aligned with the planner's per-bed area rule.
PER_UNIT_AREA_LABELS = {
    "nicu-bay": "per infant",
    "well-baby-nursery": "per bassinet",
}

# Room types whose app name maps directly to the published component name.
# Everything else with a code is a nearest match and carries medium area
# confidence in the generated room map.
EXACT_ROOM_IDS = {
    "med-surg-patient-room",
    "med-surg-double-room",
    "isolation-negative-pressure",
    "protective-isolation-room",
    "bariatric-patient-room",
    "behavioral-health-room",
    "long-term-care-room",
    "pediatric-patient-room",
    "operating-room",
    "hybrid-or",
    "cardiac-cath-lab",
    "interventional-radiology",
    "endoscopy-suite",
    "minor-procedure-room",
    "anesthesia-workroom",
    "mri-suite",
    "ct-suite",
    "xray-room",
    "ultrasound-room",
    "mammography-room",
    "nuclear-medicine-room",
    "fluoroscopy-room",
    "bone-density-room",
    "radiation-therapy-vault",
    "sleep-lab",
    "blood-bank",
    "phlebotomy-room",
    "main-pharmacy",
    "iv-cleanroom",
    "chemo-compounding",
    "satellite-pharmacy",
    "medication-room",
    "drug-storage",
    "sterile-storage",
    "dialysis-bay",
    "pt-gym",
    "hydrotherapy-pool",
    "exam-room",
    "consultation-room",
    "audiology-booth",
    "dental-operatory",
    "nurses-station",
    "clean-utility",
    "soiled-utility",
    "equipment-storage",
    "linen-room",
    "laundry-room",
    "waste-holding",
    "patient-transport",
    "staff-break-room",
    "staff-locker-room",
    "meeting-room",
    "private-office",
    "medical-records",
    "security-office",
    "medical-gas-storage",
    "water-treatment-room",
    "telecom-room",
    "pneumatic-tube-room",
}

FIXED_FF_KEYWORDS = (
    "basin",
    "handwash",
    "hand wash",
    "dispenser",
    "screen",
    "rail",
    "mirror",
    "waste",
    "sharps",
    "clinical",
    "cabinet",
    "shelf",
    "notice",
    "clock",
    "curtain",
    "track",
    "hook",
    "socket",
    "outlet",
    "isolation",
    "ppe",
    "glove",
    "sanitiser",
    "sanitizer",
    "hand",
    "board",
)

LOOSE_FF_KEYWORDS = (
    "chair",
    "table",
    "bed",
    "locker",
    "wardrobe",
    "television",
    "refrigerator",
    "sofa",
    "desk",
    "trolley",
    "stool",
    "bench",
    "coffee",
    "couch",
)

FIXED_FE_KEYWORDS = (
    "basin",
    "handwash",
    "outlet",
    "light",
    "nurse call",
    "gas",
    "vacuum",
    "air",
    "oxygen",
    "suction",
    "power",
    "data",
    "sanitary",
    "toilet",
    "shower",
    "tap",
    "dispenser",
    "screen",
    "rail",
    "clock",
    "waste",
    "sharps",
    "isolator",
    "thermostat",
    "sensor",
)


LOOSE_FE_PATTERNS = (
    re.compile(
        r"^(bed|chair|television|refrigerator|telephone|handset|stool|locker|"
        r"wardrobe|sofa|couch|desk|coffee table)\b",
        re.IGNORECASE,
    ),
    re.compile(r"\b(trolley|portable|mobile)\b", re.IGNORECASE),
)


def fetch(url: str) -> bytes:
    """Fetch a page with a small on-disk cache and polite retry/backoff.

    The public iHFG site returns HTTP 429 when several pages are requested in
    parallel. Cached HTML makes a refresh resumable and keeps the import from
    re-fetching pages that already succeeded.
    """

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_key = hashlib.sha256(url.encode("utf-8")).hexdigest()[:20]
    cache_path = CACHE_DIR / f"{cache_key}.html"
    if cache_path.exists():
        return cache_path.read_bytes()

    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": (
                "JoeHealthPlan-iHFG-Importer/1.0 "
                "(planning reference data refresh; contact: project maintainer)"
            )
        },
    )
    last_error: Exception | None = None
    for attempt in range(1, 6):
        try:
            with urllib.request.urlopen(
                request, timeout=60, context=SSL_CONTEXT
            ) as response:
                data = response.read()
            cache_path.write_bytes(data)
            time.sleep(FETCH_DELAY_SECONDS)
            return data
        except urllib.error.HTTPError as exc:
            last_error = exc
            if exc.code == 429:
                wait = 30 * attempt
                print(
                    f"Rate limited; waiting {wait}s before retry ({url})",
                    file=sys.stderr,
                )
                time.sleep(wait)
            else:
                time.sleep(5 * attempt)
        except Exception as exc:  # noqa: BLE001 - retry transient network errors
            last_error = exc
            time.sleep(5 * attempt)
    raise RuntimeError(f"Could not fetch {url}: {last_error}")


def parse_rooms() -> list[dict[str, Any]]:
    text = ROOMS_FILE.read_text(encoding="utf-8")
    rooms: list[dict[str, Any]] = []
    for block in re.split(r"\n  \{", text)[1:]:
        rid = re.search(r'id:\s*"([^"]+)"', block)
        name = re.search(r'name:\s*"([^"]+)"', block)
        category = re.search(r'category:\s*"([^"]+)"', block)
        area = re.search(r"defaultAreaSqm:\s*(\d+)", block)
        if rid and name and category and area:
            rooms.append(
                {
                    "id": rid.group(1),
                    "name": name.group(1),
                    "category": category.group(1),
                    "defaultAreaSqm": int(area.group(1)),
                }
            )
    return rooms


def load_component_index() -> dict[str, dict[str, str]]:
    root = html.fromstring(fetch(f"{BASE_URL}/StandardComponents"))
    components: dict[str, dict[str, str]] = {}
    for anchor in root.xpath(
        "//a[contains(@href, '/StandardComponents/ItemDetails/')]"
    ):
        label = " ".join(anchor.text_content().split())
        href = anchor.get("href", "")
        if not label or not href:
            continue
        code_match = re.fullmatch(r"[A-Za-z0-9.\-]+", label)
        if code_match:
            components.setdefault(
                label,
                {"name": components.get(label, {}).get("name", ""), "url": href},
            )
        else:
            # The name link normally appears before the code link. Store a
            # reverse lookup by href so the code row can fill the name.
            for code, item in components.items():
                if item["url"] == href and not item["name"]:
                    item["name"] = label
                    break
            else:
                components.setdefault(
                    f"__name__{href}",
                    {"name": label, "url": href},
                )
    # Resolve name anchors to code anchors.
    for code, item in list(components.items()):
        if not code.startswith("__name__"):
            continue
        for candidate, candidate_item in components.items():
            if candidate_item["url"] == item["url"] and not candidate.startswith(
                "__name__"
            ):
                candidate_item["name"] = item["name"]
                break
    return {
        code: item
        for code, item in components.items()
        if not code.startswith("__name__")
    }


def cell_text(row: Any, index: int) -> str:
    cells = row.xpath("./th|./td")
    if index >= len(cells):
        return ""
    return " ".join(cells[index].text_content().split())


def table_rows(table: Any) -> list[Any]:
    return table.xpath(".//tr")


def header_text(table: Any) -> list[str]:
    rows = table_rows(table)
    if not rows:
        return []
    return [cell_text(rows[0], i) for i in range(len(rows[0].xpath("./th|./td")))]


def find_table(tables: list[Any], first_header: str) -> Any | None:
    for table in tables:
        header = header_text(table)
        if header and header[0] == first_header:
            return table
    return None


def find_table_by_headers(
    tables: list[Any], required: tuple[str, ...]
) -> Any | None:
    for table in tables:
        header = header_text(table)
        if all(column in header for column in required):
            return table
    return None


def classify(text: str) -> tuple[str, str]:
    lower = text.lower()
    if "optional" in lower:
        return "optional", "priority-2"
    if "recommended" in lower:
        return "recommended", "priority-1"
    return "mandatory", "critical"


def fix_url(href: str) -> str:
    href = href.strip()
    if href.startswith("http"):
        return href
    return urllib.parse.urljoin(BASE_URL, href)


def slug(value: str) -> str:
    value = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return value[:48].strip("-") or "item"


def join_non_empty(*values: object) -> str:
    return " ".join(
        str(value).strip()
        for value in values
        if value is not None and str(value).strip()
    )


def parse_rds(code: str, url: str, component_name: str) -> dict[str, Any]:
    root = html.fromstring(fetch(url))
    tables = root.xpath("//table")
    summary: Any | None = None
    for table in tables:
        if any(cell_text(row, 0) == "Room Code" for row in table_rows(table)):
            summary = table
            break
    summary_values: dict[str, str] = {}
    if summary is not None:
        for row in table_rows(summary):
            key = cell_text(row, 0)
            value = cell_text(row, 1)
            if key and value:
                summary_values[key] = value

    area_raw = summary_values.get("Net Room Area Briefed", "")
    area_match = re.search(r"\d+(?:\.\d+)?", area_raw)
    area = float(area_match.group(0)) if area_match else None

    rows: list[dict[str, Any]] = []

    description = summary_values.get("Description / Special Requirements", "")
    if description:
        rows.append(
            {
                "section": "room-primary-information",
                "title": "Room brief and special requirements",
                "requirement": description,
                "level": "mandatory",
                "priority": "critical",
                "stage": "design",
                "appliesTo": ["patient", "staff", "visitor"],
                "quantity": "",
                "unit": "",
                "notes": summary_values.get("Occupancy", ""),
                "isKey": True,
                "sourceSection": "Description / Special Requirements",
            }
        )

    if area is not None:
        rows.append(
            {
                "section": "room-primary-information",
                "title": "Minimum net room area",
                "requirement": (
                    f"Provide at least {area:g} m² net room area for this room type. "
                    "Confirm the final minimum against the project Schedule of "
                    "Accommodation, role delineation level and local authority."
                ),
                "level": "mandatory",
                "priority": "critical",
                "stage": "design",
                "appliesTo": ["patient", "staff"],
                "quantity": f"{area:g}",
                "unit": "m²",
                "notes": summary_values.get("Hours of Operation", ""),
                "isKey": True,
                "sourceSection": "Net Room Area Briefed",
            }
        )

    fabric = find_table_by_headers(
        tables, ("ID", "Fabric", "Material", "Finish", "Specification", "Remarks")
    )
    if fabric is not None:
        for index, row in enumerate(table_rows(fabric)[1:], start=1):
            fabric_name = cell_text(row, 1)
            material = cell_text(row, 2)
            finish = cell_text(row, 3)
            spec = cell_text(row, 4)
            selection = cell_text(row, 5)
            remarks = cell_text(row, 6)
            if not any([fabric_name, material, finish, spec, selection, remarks]):
                continue
            text = join_non_empty(material, finish, spec, selection, remarks)
            level, priority = classify(join_non_empty(remarks, selection, spec))
            rows.append(
                {
                    "section": "fabric-finishes",
                    "title": join_non_empty(fabric_name or "Fabric", material),
                    "requirement": text or fabric_name,
                    "level": level,
                    "priority": priority,
                    "stage": "design",
                    "appliesTo": ["patient", "staff", "environment"],
                    "quantity": "",
                    "unit": "",
                    "notes": (
                        f"RDS item {cell_text(row, 0)}" if cell_text(row, 0) else ""
                    ),
                    "isKey": priority != "priority-2",
                    "sourceSection": "Fabric and outline specifications",
                }
            )

    ff = find_table_by_headers(
        tables, ("ID", "Description", "Category", "Group", "Qty")
    )
    if ff is not None:
        for row in table_rows(ff)[1:]:
            description_text = cell_text(row, 1)
            selection = cell_text(row, 5)
            lower = description_text.lower()
            if not description_text:
                continue
            if any(word in lower for word in LOOSE_FF_KEYWORDS):
                continue
            if not any(word in lower for word in FIXED_FF_KEYWORDS):
                continue
            level, priority = classify(join_non_empty(selection, description_text))
            rows.append(
                {
                    "section": "furniture-fittings",
                    "title": description_text,
                    "requirement": join_non_empty(selection, description_text),
                    "level": level,
                    "priority": priority,
                    "stage": "design",
                    "appliesTo": ["patient", "staff"],
                    "quantity": cell_text(row, 4),
                    "unit": "no.",
                    "notes": (
                        f"RDS item {cell_text(row, 0)}" if cell_text(row, 0) else ""
                    ),
                    "isKey": priority != "priority-2",
                    "sourceSection": "Fittings and Furniture",
                }
            )

    fe = find_table_by_headers(
        tables, ("ID", "Description", "Grp", "Qty", "Ele", "Data")
    )
    if fe is not None:
        service_columns = [
            "Ele",
            "Data",
            "CdW",
            "HtW",
            "WmW",
            "Tap",
            "Dns",
            "Gas",
        ]
        for row in table_rows(fe)[1:]:
            description_text = cell_text(row, 1)
            selection = cell_text(row, len(header_text(fe)) - 1)
            lower = description_text.lower()
            services = [
                f"{name}: {cell_text(row, header_text(fe).index(name))}"
                for name in service_columns
                if name in header_text(fe)
                and cell_text(row, header_text(fe).index(name))
                not in ("", "___", "-")
            ]
            if not description_text:
                continue
            if any(pattern.search(description_text) for pattern in LOOSE_FE_PATTERNS):
                continue
            if not services and not any(
                word in lower for word in FIXED_FE_KEYWORDS
            ):
                continue
            level, priority = classify(join_non_empty(selection, description_text))
            rows.append(
                {
                    "section": "fixtures-equipment",
                    "title": description_text,
                    "requirement": join_non_empty(
                        selection,
                        "; ".join(services),
                    ),
                    "level": level,
                    "priority": priority,
                    "stage": "all",
                    "appliesTo": ["patient", "staff"],
                    "quantity": cell_text(row, 3),
                    "unit": "no.",
                    "notes": (
                        f"RDS item {cell_text(row, 0)}" if cell_text(row, 0) else ""
                    ),
                    "isKey": priority != "priority-2",
                    "sourceSection": "Fixtures, Equipment and associated Services",
                }
            )

    services_table = find_table_by_headers(
        tables, ("ID", "Description", "Service Category", "Qty")
    )
    if services_table is not None:
        for row in table_rows(services_table)[1:]:
            description_text = cell_text(row, 1)
            category = cell_text(row, 2)
            quantity = cell_text(row, 3)
            selection = cell_text(row, 4)
            if not description_text:
                continue
            level, priority = classify(join_non_empty(selection, description_text))
            rows.append(
                {
                    "section": "building-services",
                    "title": description_text,
                    "requirement": join_non_empty(
                        selection, f"Service category: {category}" if category else ""
                    ),
                    "level": level,
                    "priority": priority,
                    "stage": "all",
                    "appliesTo": ["patient", "staff"],
                    "quantity": quantity,
                    "unit": "no.",
                    "notes": (
                        f"RDS item {cell_text(row, 0)}" if cell_text(row, 0) else ""
                    ),
                    "isKey": priority != "priority-2",
                    "sourceSection": "Services",
                }
            )

    return {
        "code": code,
        "name": component_name,
        "url": url,
        "area": area,
        "occupancy": summary_values.get("Occupancy", ""),
        "hours": summary_values.get("Hours of Operation", ""),
        "rows": rows,
    }


def main() -> int:
    rooms = parse_rooms()
    components = load_component_index()
    missing_codes = sorted(
        {
            code
            for code in ROOM_MAP.values()
            if code and code not in components
        }
    )
    if missing_codes:
        raise SystemExit(f"Unknown iHFG codes: {missing_codes}")

    unique_codes = sorted({code for code in ROOM_MAP.values() if code})
    results: dict[str, dict[str, Any]] = {}
    errors: dict[str, str] = {}
    for position, code in enumerate(unique_codes, start=1):
        print(
            f"[{position}/{len(unique_codes)}] Fetching {code}",
            file=sys.stderr,
        )
        try:
            results[code] = parse_rds(
                code,
                fix_url(components[code]["url"]),
                components[code]["name"],
            )
        except Exception as exc:  # noqa: BLE001 - report and continue
            errors[code] = str(exc)

    if errors:
        print("Failed to fetch some RDS pages:", errors, file=sys.stderr)
        if not results:
            return 1

    DATA_DIR.mkdir(parents=True, exist_ok=True)

    mapping_rows: list[dict[str, str]] = []
    requirement_rows: list[dict[str, str]] = []
    source_rows: list[dict[str, str]] = []

    # General baseline: applies to every hospital room.
    general = [
        (
            "mandatory-default",
            "Mandatory by default",
            "Treat every provision in the iHFG as mandatory unless it is explicitly marked Recommended or Optional.",
            "1.2 Levels of Recommendation",
        ),
        (
            "rds-categories",
            "Room data sheet categories",
            "Address the room primary information, fabric and finishes, furniture and fittings, fixtures and equipment, and building services in the room brief.",
            "3.4 Room Data Sheets",
        ),
        (
            "minimum-area",
            "Minimum floor area",
            "Meet the minimum floor area in the project Schedule of Accommodation and Room Data Sheet. Add 2 m² of floor area for each door above the minimum door count.",
            "3.5 Room Layout Sheets",
        ),
        (
            "layout-compliance",
            "Room layout compliance",
            "An alternative room layout must comply with the room text, minimum floor area, required heights and dimensions, clean/dirty separation and accessibility requirements.",
            "3.5 Room Layout Sheets",
        ),
        (
            "clear-dirty-separation",
            "Clean and dirty separation",
            "Maintain the clean and dirty separation shown or implied by the room data sheet and department workflow.",
            "3.5 Room Layout Sheets",
        ),
        (
            "accessibility",
            "Accessibility and clearances",
            "Provide accessible clearances and door widths that suit the room's patient population and the applicable local accessibility standard.",
            "3.5 Room Layout Sheets",
        ),
        (
            "area-measurement",
            "Area measurement",
            "Measure room area to the inside face of outside walls, the centre of walls to adjoining rooms and the full thickness of corridor walls facing rooms.",
            "4.4 Floor Area Measurement Methodology",
        ),
        (
            "wall-thickness",
            "Wall thickness allowance",
            "The minimum room area assumes 125 mm walls. Increase the room area to compensate where thicker walls reduce the usable internal area.",
            "4.4 Floor Area Measurement Methodology",
        ),
    ]
    for key, title, requirement, section in general:
        requirement_id = f"dr-general-{key}"
        source_id = "ihfg-part-b"
        requirement_rows.append(
            {
                "requirement_id": requirement_id,
                "requirement_key": key,
                "vertical": "healthcare",
                "scope": "general",
                "scope_id": "all",
                "room_category": "",
                "room_name": "",
                "section": "room-primary-information",
                "title": title,
                "requirement": requirement,
                "level": "mandatory",
                "priority": "critical",
                "stage": "design",
                "applies_to": "patient;staff;visitor",
                "quantity": "",
                "unit": "",
                "notes": "General iHFG planning rule.",
                "confidence": "high",
                "is_key": "true",
                "sort_order": "0",
                "primary_source_id": source_id,
            }
        )
        source_rows.append(
            {
                "requirement_id": requirement_id,
                "source_id": source_id,
                "role": "primary",
                "source_title": "iHFG Part B — Health Facility Briefing & Design, Planning Preliminaries",
                "publisher": "International Health Facility Guidelines (TAHPI)",
                "year": str(SOURCE_YEAR),
                "url": "https://www.healthfacilityguidelines.com/ViewPDF/ViewIndexPDF/iHFG_part_b_complete",
                "region": "International",
                "guidance_type": "guideline",
                "section_or_quote": section,
                "verified_on": VERIFIED_ON,
                "verification_note": "General planning rule.",
            }
        )

    for room in rooms:
        code = ROOM_MAP.get(room["id"])
        result = results.get(code) if code else None
        if code and result is None:
            code = None
        area = result["area"] if result and result["area"] is not None else room["defaultAreaSqm"]
        mapping_rows.append(
            {
                "room_template_id": room["id"],
                "ihfg_code": code or "",
                "ihfg_name": result["name"] if result else "",
                "ihfg_url": result["url"] if result else "",
                "match_type": (
                    "exact"
                    if result and room["id"] in EXACT_ROOM_IDS
                    else "nearest"
                    if result
                    else "unmapped"
                ),
                "minimum_area_sqm": f"{area:g}",
                "area_confidence": (
                    "high"
                    if result and room["id"] in EXACT_ROOM_IDS
                    else "medium"
                    if result
                    else "low"
                ),
                "notes": (
                    ""
                    if result
                    else "No direct iHFG RDS match; general requirements and template area target apply."
                ),
            }
        )

        if not result:
            continue

        source_id = f"ihfg-{code.lower()}"
        source_rows.append(
            {
                "requirement_id": "",
                "source_id": source_id,
                "role": "primary",
                "source_title": f"iHFG Room Data Sheet — {result['name']} ({code})",
                "publisher": "International Health Facility Guidelines (TAHPI)",
                "year": str(SOURCE_YEAR),
                "url": result["url"],
                "section_or_quote": "Online Room Data Sheet",
                "verified_on": VERIFIED_ON,
                "verification_note": "Retrieved from the public iHFG Standard Components page.",
            }
        )

        for index, row in enumerate(result["rows"], start=1):
            requirement_id = f"dr-{room['id']}-{index:03d}-{slug(row['title'])}"[:120]
            requirement_text = row["requirement"]
            per_unit = PER_UNIT_AREA_LABELS.get(room["id"])
            if per_unit and row["title"] == "Minimum net room area":
                requirement_text = requirement_text.replace(
                    "net room area for this room type",
                    f"net room area {per_unit}",
                )
            requirement_rows.append(
                {
                    "requirement_id": requirement_id,
                    "requirement_key": f"{row['section']}-{index:03d}-{slug(row['title'])}"[:120],
                    "vertical": "healthcare",
                    "scope": "room",
                    "scope_id": room["id"],
                    "room_category": room["category"],
                    "room_name": room["name"],
                    "section": row["section"],
                    "title": row["title"][:180],
                    "requirement": requirement_text,
                    "level": row["level"],
                    "priority": row["priority"],
                    "stage": row["stage"],
                    "applies_to": ";".join(row["appliesTo"]),
                    "quantity": row["quantity"],
                    "unit": row["unit"],
                    "notes": row["notes"],
                    "confidence": "high",
                    "is_key": "true",
                    "sort_order": str(index),
                    "primary_source_id": source_id,
                }
            )
            source_rows.append(
                {
                    "requirement_id": requirement_id,
                    "source_id": source_id,
                    "role": "primary",
                    "source_title": f"iHFG Room Data Sheet — {result['name']} ({code})",
                    "publisher": "International Health Facility Guidelines (TAHPI)",
                    "year": str(SOURCE_YEAR),
                    "url": result["url"],
                    "region": "International",
                    "guidance_type": "guideline",
                    "section_or_quote": row["sourceSection"],
                    "verified_on": VERIFIED_ON,
                    "verification_note": "RDS row extracted from the public iHFG page.",
                }
            )

    def write_csv(path: Path, rows: list[dict[str, str]], columns: list[str]) -> None:
        with path.open("w", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=columns)
            writer.writeheader()
            writer.writerows(rows)

    write_csv(
        DATA_DIR / "ihfg-room-map.csv",
        mapping_rows,
        [
            "room_template_id",
            "ihfg_code",
            "ihfg_name",
            "ihfg_url",
            "match_type",
            "minimum_area_sqm",
            "area_confidence",
            "notes",
        ],
    )
    write_csv(
        DATA_DIR / "catalog-design-requirements.csv",
        requirement_rows,
        [
            "requirement_id",
            "requirement_key",
            "vertical",
            "scope",
            "scope_id",
            "room_category",
            "room_name",
            "section",
            "title",
            "requirement",
            "level",
            "priority",
            "stage",
            "applies_to",
            "quantity",
            "unit",
            "notes",
            "confidence",
            "is_key",
            "sort_order",
            "primary_source_id",
        ],
    )
    write_csv(
        DATA_DIR / "catalog-design-requirement-sources.csv",
        [row for row in source_rows if row["requirement_id"]],
        [
            "requirement_id",
            "source_id",
            "role",
            "source_title",
            "publisher",
            "year",
            "url",
            "region",
            "guidance_type",
            "section_or_quote",
            "verified_on",
            "verification_note",
        ],
    )

    report = {
        "generatedAt": VERIFIED_ON,
        "rooms": len(rooms),
        "mappedRooms": sum(1 for row in mapping_rows if row["ihfg_code"]),
        "unmappedRooms": [
            row["room_template_id"]
            for row in mapping_rows
            if not row["ihfg_code"]
        ],
        "uniqueRdsPages": len(unique_codes),
        "fetchedRdsPages": len(results),
        "errors": errors,
        "requirements": len(requirement_rows),
        "sources": len([row for row in source_rows if row["requirement_id"]]),
        "generalRequirements": len(general),
    }
    (DATA_DIR / "ihfg-import-report.json").write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
