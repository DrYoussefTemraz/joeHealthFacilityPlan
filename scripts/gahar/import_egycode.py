#!/usr/bin/env python3
"""Convert the GAHAR-EgyCode workbook to checked-in reference CSVs.

The source workbook is `src/lib/planner-data/Egyptian_Code_Room_Specifications.xlsx`.
It is reviewed manually and this script keeps the seed CSVs reproducible. Run:

    python scripts/gahar/import_egycode.py

The script reads each worksheet, validates the expected headers, normalises
match types and spreads the room rows across three files:

  * prisma/data/gahar-egycode-room-specs.csv
  * prisma/data/gahar-egycode-general-rules.csv
  * prisma/data/gahar-egycode-finishes.csv
"""

from __future__ import annotations

import csv
import re
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[2]
WORKBOOK = ROOT / "src/lib/planner-data/Egyptian_Code_Room_Specifications.xlsx"
DATA_DIR = ROOT / "prisma/data"

ROOM_COLUMNS = [
    "source_room_id",
    "room_template_id",
    "kind",
    "category",
    "name_en",
    "name_ar",
    "match_type",
    "code_min_area_sqm",
    "area_basis",
    "area_basis_type",
    "area_rate_sqm",
    "area_floor_sqm",
    "single_room_min_area_sqm",
    "double_room_min_area_sqm",
    "code_min_side_m",
    "patient_beds",
    "sanitary_requirements",
    "code_utilities",
    "code_equipment_furniture",
    "code_other_requirements",
    "code_specification",
    "code_clause",
    "code_page",
    "review_note",
    "sort_order",
]

RULE_COLUMNS = [
    "id",
    "topic",
    "applies_to",
    "requirement",
    "code_clause",
    "code_page",
    "sort_order",
]

FINISH_COLUMNS = [
    "id",
    "space_type",
    "floor_criteria",
    "wall_criteria",
    "ceiling_criteria",
    "code_clause",
    "code_page",
    "sort_order",
]

MATCH_TYPES = {
    "direct": "direct",
    "partial": "partial",
    "not found": "not-found",
}

BED_BASIS = re.compile(
    r"\bper\s+(?:examination\s+bed|donor\s+bed|patient|bed|newborn|incubator|baby)\b",
    re.IGNORECASE,
)
OTHER_BASIS = re.compile(
    r"\b(?:per\s+(?:person|user|floor|sampling\s+point|workstation|general\s+theatre|clinical\s+pharmacy)|per\s+bed)\b",
    re.IGNORECASE,
)
RATE = re.compile(
    r"(\d+(?:\.\d+)?)\s*m(?:²|2)?\s*(?:/|per)\s*"
    r"(?:examination\s+bed|donor\s+bed|patient|bed|newborn|incubator|baby)\b",
    re.IGNORECASE,
)
FLOOR = re.compile(
    r"(?:minimum|min\.?)\s*(\d+(?:\.\d+)?)\s*m(?:²|2)?", re.IGNORECASE
)
SINGLE = re.compile(
    r"single(?:\s+room)?\s*[≥>=]+\s*(\d+(?:\.\d+)?)\s*m(?:²|2)?", re.IGNORECASE
)
DOUBLE = re.compile(
    r"double\s*[≥>=]+\s*(\d+(?:\.\d+)?)\s*m(?:²|2)?", re.IGNORECASE
)


def parse_area_rule(
    area: str, basis: str, patient_beds: str
) -> dict[str, str]:
    """Classify the workbook's free-text area basis for planning checks.

    `room` is a fixed minimum, `bed` scales with the placed room's effective
    bed count, `other` depends on a unit the planner does not model (staff,
    sampling points, building beds) and `none` means the code stated no area.
    """
    if not area:
        return {
            "area_basis_type": "none",
            "area_rate_sqm": "",
            "area_floor_sqm": "",
            "single_room_min_area_sqm": "",
            "double_room_min_area_sqm": "",
        }

    rate_match = RATE.search(basis)
    floor_match = FLOOR.search(basis)
    single_match = SINGLE.search(basis)
    double_match = DOUBLE.search(basis)
    single = number_text(single_match.group(1)) if single_match else ""
    double = number_text(double_match.group(1)) if double_match else ""
    floor = number_text(floor_match.group(1)) if floor_match else ""

    beds = float(patient_beds) if patient_beds else 0.0
    per_bed = bool(BED_BASIS.search(basis))
    other = bool(OTHER_BASIS.search(basis))

    if per_bed and beds > 0:
        basis_type = "bed"
        rate = number_text(rate_match.group(1)) if rate_match else area
    elif other:
        basis_type = "other"
        rate = ""
    else:
        basis_type = "room"
        rate = ""

    return {
        "area_basis_type": basis_type,
        "area_rate_sqm": rate,
        "area_floor_sqm": floor,
        "single_room_min_area_sqm": single,
        "double_room_min_area_sqm": double,
    }


def text(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value).strip()


def number_text(value: object) -> str:
    if value is None or value == "":
        return ""
    if isinstance(value, (int, float)):
        if float(value).is_integer():
            return str(int(value))
        return f"{float(value):g}"
    return str(value).strip()


def slug(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def sheet_rows(workbook: openpyxl.Workbook, name: str) -> tuple[list[str], list[dict[str, object]]]:
    sheet = workbook[name]
    rows = list(sheet.iter_rows(values_only=True))
    if not rows:
        raise SystemExit(f"Sheet {name!r} is empty")
    headers = [text(cell) for cell in rows[0]]
    result = []
    for raw in rows[1:]:
        if all(cell is None or text(cell) == "" for cell in raw):
            continue
        result.append({headers[i]: raw[i] for i in range(len(headers))})
    return headers, result


def main() -> None:
    workbook = openpyxl.load_workbook(WORKBOOK, data_only=True)

    room_headers, app_rows = sheet_rows(workbook, "Rooms")
    new_headers, new_rows = sheet_rows(workbook, "New_Rooms")
    rule_headers, rule_rows = sheet_rows(workbook, "General_Rules")
    finish_headers, finish_rows = sheet_rows(workbook, "Finishes")

    expected_room_headers = [
        "room_id",
        "room_name_en",
        "room_name_ar",
        "category",
        "code_match",
        "app_default_area_sqm",
        "code_min_area_sqm",
        "area_basis",
        "code_min_side_m",
        "patient_beds",
        "sanitary_requirements",
        "code_utilities",
        "code_equipment_furniture",
        "code_other_requirements",
        "code_clause",
        "code_page",
        "review_note",
    ]
    if room_headers != expected_room_headers:
        raise SystemExit(
            f"Unexpected Rooms headers: {room_headers!r}"
        )
    expected_new_headers = [
        "room_id",
        "room_name_en",
        "room_name_ar",
        "category",
        "code_min_area_sqm",
        "area_basis",
        "code_min_side_m",
        "code_specification",
        "code_clause",
        "code_page",
    ]
    if new_headers != expected_new_headers:
        raise SystemExit(f"Unexpected New_Rooms headers: {new_headers!r}")

    DATA_DIR.mkdir(parents=True, exist_ok=True)

    room_records: list[dict[str, str]] = []
    for index, row in enumerate(app_rows):
        raw_match = text(row["code_match"]).lower()
        match_type = MATCH_TYPES.get(raw_match)
        if not match_type:
            raise SystemExit(
                f"Unknown code_match {raw_match!r} for {text(row['room_id'])}"
            )
        room_id = text(row["room_id"])
        if not room_id:
            raise SystemExit(f"Rooms row {index + 2} has no room_id")
        area_basis = text(row["area_basis"])
        code_min_area = number_text(row["code_min_area_sqm"])
        area_rule = parse_area_rule(
            code_min_area, area_basis, number_text(row["patient_beds"])
        )
        room_records.append(
            {
                "source_room_id": room_id,
                "room_template_id": room_id,
                "kind": "app-room",
                "category": text(row["category"]),
                "name_en": text(row["room_name_en"]),
                "name_ar": text(row["room_name_ar"]),
                "match_type": match_type,
                "code_min_area_sqm": code_min_area,
                "area_basis": area_basis,
                **area_rule,
                "code_min_side_m": number_text(row["code_min_side_m"]),
                "patient_beds": number_text(row["patient_beds"]),
                "sanitary_requirements": text(row["sanitary_requirements"]),
                "code_utilities": text(row["code_utilities"]),
                "code_equipment_furniture": text(
                    row["code_equipment_furniture"]
                ),
                "code_other_requirements": text(
                    row["code_other_requirements"]
                ),
                "code_specification": "",
                "code_clause": text(row["code_clause"]),
                "code_page": text(row["code_page"]),
                "review_note": text(row["review_note"]),
                "sort_order": str(index),
            }
        )

    for index, row in enumerate(new_rows):
        source_id = text(row["room_id"])
        if not source_id:
            raise SystemExit(f"New_Rooms row {index + 2} has no room_id")
        area_basis = text(row["area_basis"])
        code_min_area = number_text(row["code_min_area_sqm"])
        area_rule = parse_area_rule(code_min_area, area_basis, "")
        room_records.append(
            {
                "source_room_id": source_id,
                "room_template_id": "",
                "kind": "new-room",
                "category": text(row["category"]),
                "name_en": text(row["room_name_en"]),
                "name_ar": text(row["room_name_ar"]),
                "match_type": "new",
                "code_min_area_sqm": code_min_area,
                "area_basis": area_basis,
                **area_rule,
                "code_min_side_m": number_text(row["code_min_side_m"]),
                "patient_beds": "",
                "sanitary_requirements": "",
                "code_utilities": "",
                "code_equipment_furniture": "",
                "code_other_requirements": "",
                "code_specification": text(row["code_specification"]),
                "code_clause": text(row["code_clause"]),
                "code_page": text(row["code_page"]),
                "review_note": "",
                "sort_order": str(index),
            }
        )

    rules = []
    for index, row in enumerate(rule_rows):
        topic = text(row["topic"])
        rules.append(
            {
                "id": f"gahar-rule-{index + 1}",
                "topic": topic,
                "applies_to": text(row["applies_to"]),
                "requirement": text(row["requirement"]),
                "code_clause": text(row["code_clause"]),
                "code_page": text(row["code_page"]),
                "sort_order": str(index),
            }
        )

    finishes = []
    for index, row in enumerate(finish_rows):
        space_type = text(row["space_type"])
        finishes.append(
            {
                "id": f"gahar-finish-{index + 1}-{slug(space_type)[:36]}",
                "space_type": space_type,
                "floor_criteria": text(row["floor_criteria"]),
                "wall_criteria": text(row["wall_criteria"]),
                "ceiling_criteria": text(row["ceiling_criteria"]),
                "code_clause": text(row["code_clause"]),
                "code_page": text(row["code_page"]),
                "sort_order": str(index),
            }
        )

    outputs = [
        ("gahar-egycode-room-specs.csv", ROOM_COLUMNS, room_records),
        ("gahar-egycode-general-rules.csv", RULE_COLUMNS, rules),
        ("gahar-egycode-finishes.csv", FINISH_COLUMNS, finishes),
    ]
    for filename, columns, records in outputs:
        path = DATA_DIR / filename
        with path.open("w", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(
                handle, fieldnames=columns, lineterminator="\n"
            )
            writer.writeheader()
            writer.writerows(records)
        print(f"Wrote {len(records)} rows to {path.relative_to(ROOT)}")

    app_count = sum(1 for row in room_records if row["kind"] == "app-room")
    new_count = sum(1 for row in room_records if row["kind"] == "new-room")
    print(f"{app_count} app rooms and {new_count} new code room types")


if __name__ == "__main__":
    main()
