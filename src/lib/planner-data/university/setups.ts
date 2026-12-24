import type { RecommendedAsset } from "@/lib/types";

/** Compact helper for the recommended-setup lists. */
export const q = (assetId: string, quantity = 1): RecommendedAsset => ({
  assetId,
  quantity,
});

export const lectureTheatreLarge: RecommendedAsset[] = [
  q("university-lecture-seat-row", 60),
  q("university-lectern"),
  q("university-whiteboard"),
  q("university-teaching-wall-display"),
  q("university-lecture-capture-system"),
  q("university-hearing-loop-system"),
  q("university-av-control-processor"),
  q("university-wireless-access-point"),
  q("university-accessible-desk"),
  q("university-waste-bin"),
];

export const lectureTheatreMedium: RecommendedAsset[] = [
  q("university-lecture-seat-row", 36),
  q("university-lectern"),
  q("university-whiteboard"),
  q("university-teaching-wall-display"),
  q("university-lecture-capture-system"),
  q("university-hearing-loop-system"),
  q("university-av-control-processor"),
  q("university-wireless-access-point"),
  q("university-accessible-desk"),
  q("university-waste-bin"),
];

export const classroomStandard: RecommendedAsset[] = [
  q("university-student-desk-chair", 50),
  q("university-lectern"),
  q("university-whiteboard"),
  q("university-teaching-wall-display"),
  q("university-video-conferencing-bar"),
  q("university-hearing-loop-system"),
  q("university-wireless-access-point"),
  q("university-accessible-desk"),
  q("university-waste-bin"),
];

export const seminarRoom: RecommendedAsset[] = [
  q("university-seminar-table", 6),
  q("university-study-chair", 24),
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-video-conferencing-bar"),
  q("university-hearing-loop-system"),
  q("university-wireless-access-point"),
  q("university-accessible-desk"),
  q("university-waste-bin"),
];

export const tutorialRoom: RecommendedAsset[] = [
  q("university-seminar-table", 4),
  q("university-study-chair", 16),
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-video-conferencing-bar"),
  q("university-wireless-access-point"),
  q("university-accessible-desk"),
  q("university-waste-bin"),
];

export const examinationHall: RecommendedAsset[] = [
  q("university-student-desk-chair", 250),
  q("university-whiteboard"),
  q("university-teaching-wall-display"),
  q("university-hearing-loop-system"),
  q("university-wireless-access-point"),
  q("university-accessible-desk"),
  q("university-waste-bin"),
];

export const auditorium: RecommendedAsset[] = [
  q("university-lecture-seat-row", 100),
  q("university-lectern"),
  q("university-whiteboard"),
  q("university-teaching-wall-display"),
  q("university-lecture-capture-system"),
  q("university-hearing-loop-system"),
  q("university-av-control-processor"),
  q("university-wireless-access-point"),
  q("university-accessible-desk"),
  q("university-waste-bin"),
];

export const anatomyLab: RecommendedAsset[] = [
  q("university-lab-bench", 4),
  q("university-lab-stool", 4),
  q("university-teaching-wall-display"),
  q("university-chemical-storage-cabinet"),
  q("university-safety-shower-eyewash"),
  q("university-lab-data-logger"),
  q("university-computer-desk"),
  q("university-waste-bin"),
  q("university-anatomy-manikin-set", 2),
  q("university-microscope-set"),
];

export const physiologyLab: RecommendedAsset[] = [
  q("university-lab-bench", 4),
  q("university-lab-stool", 4),
  q("university-teaching-wall-display"),
  q("university-chemical-storage-cabinet"),
  q("university-safety-shower-eyewash"),
  q("university-lab-data-logger", 4),
  q("university-computer-desk"),
  q("university-waste-bin"),
];

export const histologyLab: RecommendedAsset[] = [
  q("university-lab-bench", 4),
  q("university-lab-stool", 4),
  q("university-teaching-wall-display"),
  q("university-chemical-storage-cabinet"),
  q("university-safety-shower-eyewash"),
  q("university-lab-data-logger"),
  q("university-computer-desk"),
  q("university-waste-bin"),
  q("university-microscope-set", 4),
  q("university-autoclave"),
];

export const microbiologyLab: RecommendedAsset[] = [
  q("university-lab-bench", 4),
  q("university-lab-stool", 4),
  q("university-teaching-wall-display"),
  q("university-chemical-storage-cabinet"),
  q("university-safety-shower-eyewash"),
  q("university-lab-data-logger"),
  q("university-computer-desk"),
  q("university-waste-bin"),
  q("university-autoclave"),
  q("university-microscope-set", 2),
  q("university-fume-hood"),
];

export const biochemistryLab: RecommendedAsset[] = [
  q("university-lab-bench", 4),
  q("university-lab-stool", 4),
  q("university-teaching-wall-display"),
  q("university-chemical-storage-cabinet"),
  q("university-safety-shower-eyewash"),
  q("university-lab-data-logger"),
  q("university-computer-desk"),
  q("university-waste-bin"),
  q("university-fume-hood"),
  q("university-centrifuge", 2),
];

export const hematologyLab: RecommendedAsset[] = [
  q("university-lab-bench", 4),
  q("university-lab-stool", 4),
  q("university-teaching-wall-display"),
  q("university-chemical-storage-cabinet"),
  q("university-safety-shower-eyewash"),
  q("university-lab-data-logger"),
  q("university-computer-desk"),
  q("university-waste-bin"),
  q("university-microscope-set", 2),
  q("university-centrifuge"),
];

export const pharmacologyLab: RecommendedAsset[] = [
  q("university-lab-bench", 4),
  q("university-lab-stool", 4),
  q("university-teaching-wall-display"),
  q("university-chemical-storage-cabinet"),
  q("university-safety-shower-eyewash"),
  q("university-lab-data-logger", 3),
  q("university-computer-desk"),
  q("university-waste-bin"),
  q("university-fume-hood"),
];

export const communityHealthLab: RecommendedAsset[] = [
  q("university-lab-bench", 4),
  q("university-lab-stool", 4),
  q("university-teaching-wall-display"),
  q("university-chemical-storage-cabinet"),
  q("university-safety-shower-eyewash"),
  q("university-lab-data-logger", 3),
  q("university-computer-desk"),
  q("university-waste-bin"),
  q("university-accessible-desk", 2),
];

export const clinicalSkillsOsce: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-lab-stool", 4),
  q("university-accessible-desk"),
  q("university-waste-bin"),
  q("university-patient-simulator"),
  q("university-practice-manikin-ventilation", 2),
  q("university-hospital-bed-electric", 2),
  q("university-exam-cubicle", 4),
  q("university-anatomy-manikin-set"),
];

export const nursingSkillsLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-lab-stool", 4),
  q("university-accessible-desk"),
  q("university-waste-bin"),
  q("university-hospital-bed-electric", 2),
  q("university-practice-manikin-ventilation", 2),
  q("university-exam-cubicle", 4),
  q("university-anatomy-manikin-set"),
];

export const maternalChildSkillsLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-lab-stool", 4),
  q("university-accessible-desk"),
  q("university-waste-bin"),
  q("university-practice-manikin-ventilation", 2),
  q("university-hospital-bed-electric"),
  q("university-patient-simulator"),
];

export const pharmacyCompoundingLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-lab-stool", 4),
  q("university-accessible-desk"),
  q("university-waste-bin"),
  q("university-pharmacy-compounding-bench", 2),
  q("university-fume-hood"),
  q("university-lab-bench", 2),
];

export const pharmacyDispensingLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-lab-stool", 4),
  q("university-accessible-desk"),
  q("university-waste-bin"),
  q("university-pharmacy-shelving", 4),
  q("university-lab-bench", 2),
];

export const dentalPreclinicalLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-lab-stool", 4),
  q("university-accessible-desk"),
  q("university-waste-bin"),
  q("university-dental-simulation-unit", 8),
  q("university-autoclave"),
  q("university-fume-hood"),
];

export const physiotherapyRehabLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-lab-stool", 4),
  q("university-accessible-desk"),
  q("university-waste-bin"),
  q("university-physio-treatment-plinth", 4),
  q("university-hospital-bed-electric"),
];

export const medicalImagingLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-lab-stool", 4),
  q("university-accessible-desk"),
  q("university-waste-bin"),
  q("university-medical-imaging-trainer", 2),
  q("university-computer-desk", 2),
];

export const biomedicalInstrumentationLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-lab-stool", 4),
  q("university-accessible-desk"),
  q("university-waste-bin"),
  q("university-oscilloscope-bench", 4),
  q("university-lab-data-logger"),
  q("university-computer-desk", 2),
];

export const programmingLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 40),
  q("university-waste-bin"),
  q("university-computer-desk", 20),
  q("university-laptop-cart-40"),
];

export const hardwareArchitectureLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 30),
  q("university-waste-bin"),
  q("university-computer-desk", 15),
  q("university-iot-sensor-kit", 10),
  q("university-oscilloscope-bench", 4),
  q("university-laptop-cart-40"),
];

export const networkingLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 30),
  q("university-waste-bin"),
  q("university-network-switch-rack"),
  q("university-server-rack"),
  q("university-computer-desk", 15),
  q("university-laptop-cart-40"),
];

export const cybersecurityLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 30),
  q("university-waste-bin"),
  q("university-server-rack", 2),
  q("university-network-switch-rack"),
  q("university-computer-desk", 15),
  q("university-laptop-cart-40"),
];

export const aiMlLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 30),
  q("university-waste-bin"),
  q("university-server-rack"),
  q("university-computer-desk", 15),
  q("university-laptop-cart-40"),
];

export const dataScienceLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 36),
  q("university-waste-bin"),
  q("university-computer-desk", 18),
  q("university-laptop-cart-40"),
];

export const roboticsIotLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 30),
  q("university-waste-bin"),
  q("university-robotics-arm", 2),
  q("university-drone-lab-kit", 2),
  q("university-iot-sensor-kit", 10),
  q("university-3d-printer"),
  q("university-oscilloscope-bench", 2),
  q("university-computer-desk", 6),
];

export const electronicsLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 30),
  q("university-waste-bin"),
  q("university-oscilloscope-bench", 8),
  q("university-iot-sensor-kit", 8),
  q("university-computer-desk", 4),
];

export const softwareStudio: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 40),
  q("university-waste-bin"),
  q("university-computer-desk", 20),
  q("university-laptop-cart-40"),
];

export const mobileArVrLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 24),
  q("university-waste-bin"),
  q("university-vr-headset-set", 6),
  q("university-computer-desk", 12),
  q("university-laptop-cart-40"),
];

export const serverCloudLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 20),
  q("university-waste-bin"),
  q("university-server-rack", 2),
  q("university-network-switch-rack", 2),
  q("university-computer-desk", 6),
];

export const makerspace: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 40),
  q("university-waste-bin"),
  q("university-3d-printer", 4),
  q("university-laser-cutter", 2),
  q("university-cnc-mill", 2),
  q("university-robotics-arm"),
  q("university-iot-sensor-kit", 8),
  q("university-computer-desk", 8),
];

export const businessComputerLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 40),
  q("university-waste-bin"),
  q("university-computer-desk", 20),
  q("university-laptop-cart-40"),
];

export const financeTradingLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 30),
  q("university-waste-bin"),
  q("university-trading-terminal", 15),
  q("university-market-wall-display"),
  q("university-trading-desk", 4),
];

export const accountingAuditLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 30),
  q("university-waste-bin"),
  q("university-computer-desk", 15),
  q("university-laptop-cart-40"),
];

export const marketingConsumerLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 30),
  q("university-waste-bin"),
  q("university-computer-desk", 15),
  q("university-lab-data-logger"),
];

export const misAnalyticsLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 36),
  q("university-waste-bin"),
  q("university-computer-desk", 18),
  q("university-laptop-cart-40"),
];

export const economicsStatsLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 36),
  q("university-waste-bin"),
  q("university-computer-desk", 18),
  q("university-lab-data-logger"),
];

export const entrepreneurshipIncubator: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 40),
  q("university-waste-bin"),
  q("university-computer-desk", 10),
  q("university-laptop-cart-40"),
];

export const caseStudyRoom: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 24),
  q("university-waste-bin"),
  q("university-computer-desk", 8),
  q("university-video-conferencing-bar"),
];

export const supplyChainLab: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 30),
  q("university-waste-bin"),
  q("university-computer-desk", 15),
  q("university-trading-desk", 2),
  q("university-lab-data-logger"),
];

export const careerCentre: RecommendedAsset[] = [
  q("university-teaching-wall-display"),
  q("university-whiteboard"),
  q("university-wireless-access-point"),
  q("university-study-chair", 20),
  q("university-waste-bin"),
  q("university-computer-desk", 6),
  q("university-video-conferencing-bar"),
];

export const mainLibrary: RecommendedAsset[] = [
  q("university-library-shelving", 20),
  q("university-library-reading-table", 20),
  q("university-study-chair", 80),
  q("university-study-carrel", 10),
  q("university-soft-seating-set", 4),
  q("university-teaching-wall-display"),
  q("university-wireless-access-point"),
  q("university-lockers-bank"),
  q("university-waste-bin"),
  q("university-recycling-station"),
];

export const silentReadingRoom: RecommendedAsset[] = [
  q("university-study-carrel", 20),
  q("university-library-reading-table", 10),
  q("university-study-chair", 40),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const groupStudyRoom: RecommendedAsset[] = [
  q("university-library-reading-table", 2),
  q("university-study-chair", 8),
  q("university-study-carrel", 2),
  q("university-teaching-wall-display"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const facultyOffice: RecommendedAsset[] = [
  q("university-office-desk", 2),
  q("university-office-chair", 2),
  q("university-filing-cabinet"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const departmentHeadOffice: RecommendedAsset[] = [
  q("university-office-desk"),
  q("university-office-chair", 2),
  q("university-meeting-table"),
  q("university-filing-cabinet"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const deanOffice: RecommendedAsset[] = [
  q("university-office-desk"),
  q("university-office-chair", 2),
  q("university-meeting-table"),
  q("university-filing-cabinet"),
  q("university-video-conferencing-bar"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const meetingRoom: RecommendedAsset[] = [
  q("university-meeting-table", 2),
  q("university-office-chair", 12),
  q("university-video-conferencing-bar"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const postgraduateResearchRoom: RecommendedAsset[] = [
  q("university-office-desk", 8),
  q("university-office-chair", 8),
  q("university-filing-cabinet", 2),
  q("university-meeting-table"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const facultyLounge: RecommendedAsset[] = [
  q("university-office-desk", 2),
  q("university-office-chair", 10),
  q("university-meeting-table", 2),
  q("university-video-conferencing-bar"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const admissionsRegistrar: RecommendedAsset[] = [
  q("university-reception-desk"),
  q("university-office-chair", 10),
  q("university-soft-seating-set"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const studentAffairs: RecommendedAsset[] = [
  q("university-reception-desk"),
  q("university-office-chair", 10),
  q("university-soft-seating-set"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const counsellingCentre: RecommendedAsset[] = [
  q("university-office-chair", 6),
  q("university-soft-seating-set", 2),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const studentLoungeCafeteria: RecommendedAsset[] = [
  q("university-cafe-table-set", 25),
  q("university-soft-seating-set", 6),
  q("university-office-chair", 10),
  q("university-reception-desk"),
  q("university-wireless-access-point"),
  q("university-waste-bin", 4),
  q("university-recycling-station", 2),
];

export const studentServicesReception: RecommendedAsset[] = [
  q("university-reception-desk"),
  q("university-soft-seating-set", 2),
  q("university-office-chair", 4),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const accessibleRestroomBlock: RecommendedAsset[] = [
  q("university-bathroom-fixture-set", 2),
  q("university-accessible-bathroom-kit", 2),
  q("university-emergency-call-point"),
  q("university-waste-bin", 2),
];

export const restroomBlock: RecommendedAsset[] = [
  q("university-bathroom-fixture-set", 3),
  q("university-accessible-bathroom-kit"),
  q("university-emergency-call-point"),
  q("university-waste-bin", 3),
];

export const reprographicsCentre: RecommendedAsset[] = [
  q("university-storage-shelving", 4),
  q("university-recycling-station"),
  q("university-study-chair", 2),
];

export const centralStores: RecommendedAsset[] = [
  q("university-storage-shelving", 10),
  q("university-lockers-bank", 2),
];

export const securityOffice: RecommendedAsset[] = [
  q("university-security-camera", 4),
  q("university-cctv-nvr"),
  q("university-access-control-reader"),
  q("university-study-chair", 2),
];

export const firstAidRoom: RecommendedAsset[] = [
  q("university-first-aid-cabinet"),
  q("university-office-chair"),
  q("university-storage-shelving"),
  q("university-emergency-call-point"),
];

export const prayerRoom: RecommendedAsset[] = [
  q("university-prayer-mat-cabinet", 2),
  q("university-storage-shelving"),
  q("university-emergency-call-point"),
];

export const avControlRoom: RecommendedAsset[] = [
  q("university-av-control-processor"),
  q("university-study-chair", 2),
];

export const itServerRoom: RecommendedAsset[] = [
  q("university-server-rack", 2),
  q("university-network-switch-rack"),
  q("university-wifi-controller"),
  q("university-cctv-nvr"),
];

export const cleaningWasteRoom: RecommendedAsset[] = [
  q("university-storage-shelving", 2),
  q("university-recycling-station"),
  q("university-waste-bin", 2),
];

export const adminFinanceOffice: RecommendedAsset[] = [
  q("university-office-desk", 6),
  q("university-office-chair", 8),
  q("university-filing-cabinet", 4),
  q("university-meeting-table"),
  q("university-soft-seating-set"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const hrOffice: RecommendedAsset[] = [
  q("university-office-desk", 3),
  q("university-office-chair", 5),
  q("university-filing-cabinet", 2),
  q("university-meeting-table"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const itOffice: RecommendedAsset[] = [
  q("university-office-desk", 4),
  q("university-office-chair", 6),
  q("university-filing-cabinet"),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const staffBreakRoom: RecommendedAsset[] = [
  q("university-soft-seating-set", 2),
  q("university-office-chair", 8),
  q("university-meeting-table", 2),
  q("university-wireless-access-point"),
  q("university-waste-bin"),
];

export const mainPlantRoom: RecommendedAsset[] = [
  q("university-chiller"),
  q("university-boiler"),
  q("university-water-treatment-plant"),
  q("university-fire-pump-set"),
  q("university-bms-control-panel"),
];

export const electricalRoom: RecommendedAsset[] = [
  q("university-ups-system"),
  q("university-bms-control-panel"),
];

export const generatorRoom: RecommendedAsset[] = [
  q("university-generator-set"),
];

export const ahuRoom: RecommendedAsset[] = [
  q("university-ahu"),
];

export const waterTreatmentRoom: RecommendedAsset[] = [
  q("university-water-treatment-plant"),
  q("university-fire-pump-set"),
];

export const chillerPlant: RecommendedAsset[] = [
  q("university-chiller", 2),
  q("university-bms-control-panel"),
];
