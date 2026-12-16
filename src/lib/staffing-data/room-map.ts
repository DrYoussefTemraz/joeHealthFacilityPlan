/**
 * Room-template to HR-department mapping. Every seeded room must have a
 * mapping; the seed fails if one is missing or points at the wrong vertical.
 */
export const ROOM_STAFFING_DEPARTMENT: Record<string, string> = {
  // Hospital: inpatient
  "med-surg-patient-room": "dept-inpatient-wards",
  "med-surg-double-room": "dept-inpatient-wards",
  "isolation-negative-pressure": "dept-inpatient-wards",
  "protective-isolation-room": "dept-inpatient-wards",
  "bariatric-patient-room": "dept-inpatient-wards",
  "behavioral-health-room": "dept-inpatient-wards",
  "palliative-care-room": "dept-inpatient-wards",
  "step-down-room": "dept-inpatient-wards",
  "long-term-care-room": "dept-inpatient-wards",

  // Hospital: critical care
  "icu-bay": "dept-icu",
  "icu-multi-bay": "dept-icu",
  "ccu-bay": "dept-cardiology",
  "nicu-bay": "dept-pediatrics",
  "picu-room": "dept-pediatrics",
  "trauma-icu-bay": "dept-icu",
  "burn-unit-room": "dept-icu",
  "high-dependency-unit": "dept-icu",
  "isolation-icu-room": "dept-icu",

  // Hospital: maternal & pediatric
  "ldr-room": "dept-obgyn",
  "postpartum-room": "dept-obgyn",
  "antepartum-room": "dept-obgyn",
  "well-baby-nursery": "dept-pediatrics",
  "pediatric-patient-room": "dept-pediatrics",
  "pediatric-play-room": "dept-pediatrics",
  "lactation-room": "dept-obgyn",

  // Hospital: surgical & procedural
  "operating-room": "dept-operating-rooms",
  "hybrid-or": "dept-operating-rooms",
  "cardiac-cath-lab": "dept-cath-lab",
  "interventional-radiology": "dept-radiology",
  "endoscopy-suite": "dept-endoscopy",
  "minor-procedure-room": "dept-outpatient-clinics",
  "pre-op-holding": "dept-operating-rooms",
  "pacu-bay": "dept-operating-rooms",
  "phase-2-recovery": "dept-operating-rooms",
  "sterile-core": "dept-cssd",
  "anesthesia-workroom": "dept-operating-rooms",
  "cast-room": "dept-outpatient-clinics",

  // Hospital: emergency & trauma
  "ed-exam-bay": "dept-emergency",
  "trauma-resus-bay": "dept-emergency",
  "ed-triage": "dept-emergency",
  "behavioral-crisis-room": "dept-emergency",
  "ed-decontamination": "dept-emergency",
  "ambulance-bay": "dept-emergency",
  "fast-track-bay": "dept-emergency",

  // Hospital: diagnostic imaging
  "mri-suite": "dept-radiology",
  "ct-suite": "dept-radiology",
  "xray-room": "dept-radiology",
  "ultrasound-room": "dept-radiology",
  "mammography-room": "dept-radiology",
  "nuclear-medicine-room": "dept-radiology",
  "pet-ct-suite": "dept-radiology",
  "fluoroscopy-room": "dept-radiology",
  "echo-stress-lab": "dept-cardiology",
  "bone-density-room": "dept-radiology",
  "radiation-therapy-vault": "dept-oncology",
  "neurodiagnostics-room": "dept-radiology",
  "pulmonary-function-lab": "dept-radiology",
  "sleep-lab": "dept-radiology",

  // Hospital: laboratory & pathology
  "clinical-chemistry-lab": "dept-laboratory",
  "hematology-lab": "dept-laboratory",
  "microbiology-lab": "dept-laboratory",
  "blood-bank": "dept-laboratory",
  "histology-lab": "dept-laboratory",
  "cytology-lab": "dept-laboratory",
  "phlebotomy-room": "dept-laboratory",
  "point-of-care-testing": "dept-laboratory",
  "autopsy-suite": "dept-laboratory",

  // Hospital: pharmacy
  "main-pharmacy": "dept-pharmacy",
  "iv-cleanroom": "dept-pharmacy",
  "chemo-compounding": "dept-pharmacy",
  "satellite-pharmacy": "dept-pharmacy",
  "medication-room": "dept-pharmacy",
  "drug-storage": "dept-pharmacy",

  // Hospital: sterile processing
  "cssd-decontamination": "dept-cssd",
  "cssd-assembly": "dept-cssd",
  "sterilizer-room": "dept-cssd",
  "sterile-storage": "dept-cssd",
  "scope-reprocessing": "dept-cssd",

  // Hospital: renal & infusion
  "dialysis-bay": "dept-dialysis",
  "home-dialysis-training": "dept-dialysis",
  "infusion-chemo-bay": "dept-oncology",
  "apheresis-room": "dept-oncology",

  // Hospital: rehabilitation
  "pt-gym": "dept-physiotherapy",
  "ot-room": "dept-physiotherapy",
  "speech-therapy-room": "dept-physiotherapy",
  "hydrotherapy-pool": "dept-physiotherapy",
  "gait-lab": "dept-physiotherapy",

  // Hospital: ambulatory
  "exam-room": "dept-outpatient-clinics",
  "consultation-room": "dept-outpatient-clinics",
  "telehealth-room": "dept-outpatient-clinics",
  "immunization-room": "dept-outpatient-clinics",
  "audiology-booth": "dept-outpatient-clinics",
  "ophthalmology-exam-room": "dept-ophthalmology",
  "dental-operatory": "dept-dental",
  "wound-care-room": "dept-outpatient-clinics",
  "minor-surgery-room": "dept-outpatient-clinics",

  // Hospital: support & logistics
  "nurses-station": "dept-inpatient-wards",
  "main-reception": "dept-patient-services",
  "clean-utility": "dept-housekeeping",
  "soiled-utility": "dept-housekeeping",
  "equipment-storage": "dept-procurement",
  "biomedical-workshop": "dept-biomedical-engineering",
  "linen-room": "dept-housekeeping",
  "dietary-kitchen": "dept-catering",
  "laundry-room": "dept-laundry",
  "waste-holding": "dept-housekeeping",
  "materials-management": "dept-procurement",
  "central-monitoring": "dept-icu",
  "patient-transport": "dept-patient-services",

  // Hospital: administrative & staff
  "staff-break-room": "dept-administration",
  "on-call-room": "dept-administration",
  "staff-locker-room": "dept-administration",
  "meeting-room": "dept-administration",
  "private-office": "dept-administration",
  "open-office": "dept-administration",
  "medical-records": "dept-health-information",
  "it-server-room": "dept-it",
  "security-office": "dept-security",
  "education-room": "dept-administration",

  // Hospital: plant & engineering
  "mechanical-plant": "dept-facilities",
  "electrical-room": "dept-facilities",
  "generator-room": "dept-facilities",
  "medical-gas-storage": "dept-facilities",
  "medical-vacuum-room": "dept-facilities",
  "boiler-room": "dept-facilities",
  "chiller-plant": "dept-facilities",
  "ahu-room": "dept-facilities",
  "water-treatment-room": "dept-facilities",
  "ups-room": "dept-facilities",
  "telecom-room": "dept-facilities",
  "fire-pump-room": "dept-facilities",
  "oxygen-bulk-storage": "dept-facilities",
  "compressed-air-plant": "dept-facilities",
  "pneumatic-tube-room": "dept-facilities",

  // Hotel: guest rooms and suites
  "hotel-standard-king-room": "hotel-dept-housekeeping",
  "hotel-standard-double-queen-room": "hotel-dept-housekeeping",
  "hotel-twin-room": "hotel-dept-housekeeping",
  "hotel-accessible-king-room": "hotel-dept-housekeeping",
  "hotel-family-room": "hotel-dept-housekeeping",
  "hotel-connecting-king-room": "hotel-dept-housekeeping",
  "hotel-club-room": "hotel-dept-housekeeping",
  "hotel-extended-stay-studio": "hotel-dept-housekeeping",
  "hotel-resort-king-room": "hotel-dept-housekeeping",
  "hotel-junior-suite": "hotel-dept-housekeeping",
  "hotel-executive-suite": "hotel-dept-housekeeping",
  "hotel-presidential-suite": "hotel-dept-housekeeping",
  "hotel-family-suite": "hotel-dept-housekeeping",
  "hotel-serviced-apartment": "hotel-dept-housekeeping",

  // Hotel: front office
  "hotel-main-lobby": "hotel-dept-front-office",
  "hotel-reception": "hotel-dept-front-office",
  "hotel-concierge-desk": "hotel-dept-front-office",
  "hotel-bell-stand": "hotel-dept-front-office",
  "hotel-luggage-storage": "hotel-dept-front-office",
  "hotel-lobby-lounge": "hotel-dept-front-office",
  "hotel-executive-lounge": "hotel-dept-front-office",

  // Hotel: food & beverage
  "hotel-all-day-dining": "hotel-dept-food-beverage",
  "hotel-specialty-restaurant": "hotel-dept-food-beverage",
  "hotel-bar-lounge": "hotel-dept-food-beverage",
  "hotel-lobby-cafe": "hotel-dept-food-beverage",
  "hotel-room-service-station": "hotel-dept-food-beverage",

  // Hotel: kitchen
  "hotel-main-production-kitchen": "hotel-dept-kitchen",
  "hotel-pastry-kitchen": "hotel-dept-kitchen",
  "hotel-cold-kitchen": "hotel-dept-kitchen",
  "hotel-dishwash-area": "hotel-dept-kitchen",
  "hotel-banquet-servery": "hotel-dept-kitchen",

  // Hotel: meeting & events
  "hotel-grand-ballroom": "hotel-dept-food-beverage",
  "hotel-meeting-room": "hotel-dept-food-beverage",
  "hotel-boardroom": "hotel-dept-food-beverage",
  "hotel-pre-function-area": "hotel-dept-food-beverage",
  "hotel-av-control-room": "hotel-dept-it",

  // Hotel: wellness & leisure
  "hotel-fitness-centre": "hotel-dept-spa",
  "hotel-spa-treatment-room": "hotel-dept-spa",
  "hotel-sauna-steam-suite": "hotel-dept-spa",
  "hotel-indoor-pool": "hotel-dept-spa",
  "hotel-kids-club": "hotel-dept-spa",

  // Hotel: housekeeping & laundry
  "hotel-housekeeping-office": "hotel-dept-housekeeping",
  "hotel-linen-room": "hotel-dept-housekeeping",
  "hotel-on-premise-laundry": "hotel-dept-laundry",
  "hotel-uniform-valet": "hotel-dept-laundry",

  // Hotel: back of house
  "hotel-loading-dock": "hotel-dept-purchasing",
  "hotel-receiving-storage": "hotel-dept-purchasing",
  "hotel-waste-room": "hotel-dept-housekeeping",
  "hotel-staff-entrance": "hotel-dept-human-resources",

  // Hotel: administrative & staff
  "hotel-admin-office": "hotel-dept-administration",
  "hotel-staff-break-room": "hotel-dept-human-resources",
  "hotel-locker-room": "hotel-dept-human-resources",
  "hotel-training-room": "hotel-dept-human-resources",

  // Hotel: guest services
  "hotel-business-centre": "hotel-dept-front-office",
  "hotel-gift-shop": "hotel-dept-front-office",
  "hotel-guest-laundry": "hotel-dept-front-office",

  // Hotel: health & safety
  "hotel-first-aid-room": "hotel-dept-security",
  "hotel-security-office": "hotel-dept-security",
  "hotel-fire-control-room": "hotel-dept-security",

  // Hotel: parking & transport
  "hotel-parking-deck": "hotel-dept-security",
  "hotel-ev-charging-bay": "hotel-dept-security",
  "hotel-valet-desk": "hotel-dept-front-office",

  // Hotel: outdoor leisure
  "hotel-pool-deck": "hotel-dept-spa",
  "hotel-garden-terrace": "hotel-dept-spa",
  "hotel-outdoor-bar": "hotel-dept-food-beverage",

  // Hotel: engineering plant
  "hotel-main-plant-room": "hotel-dept-engineering",
  "hotel-electrical-room": "hotel-dept-engineering",
  "hotel-hvac-plant-room": "hotel-dept-engineering",
  "hotel-water-treatment-room": "hotel-dept-engineering",
  "hotel-generator-room": "hotel-dept-engineering",
};
