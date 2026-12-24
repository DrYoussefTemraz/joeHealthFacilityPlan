import type { StaffingDepartmentSeed } from "./types";

/** Curated university staffing org units. */
export const universityStaffingDepartments: StaffingDepartmentSeed[] = [
  {
    id: "uni-dept-medicine",
    vertical: "universities",
    name: "Medicine & Health Sciences",
    departmentType: "academic",
    description: "Medical, nursing, pharmacy, dental, physiotherapy, laboratory, imaging and biomedical teaching.",
  },
  {
    id: "uni-dept-computer-science",
    vertical: "universities",
    name: "Computer Science & Engineering",
    departmentType: "academic",
    description: "Computer science, software engineering, AI, data, cybersecurity, networking and robotics teaching.",
  },
  {
    id: "uni-dept-business",
    vertical: "universities",
    name: "Business & Economics",
    departmentType: "academic",
    description: "Accounting, finance, marketing, management, MIS, economics, entrepreneurship and supply chain teaching.",
  },
  {
    id: "uni-dept-teaching-shared",
    vertical: "universities",
    name: "Shared teaching",
    departmentType: "academic",
    description: "Lecture theatres, classrooms, seminars, tutorials, exam hall and auditorium.",
  },
  {
    id: "uni-dept-academic-admin",
    vertical: "universities",
    name: "Academic affairs",
    departmentType: "academic",
    description: "Dean, department head and faculty offices, meeting rooms and postgraduate research.",
  },
  {
    id: "uni-dept-library",
    vertical: "universities",
    name: "Library & learning services",
    departmentType: "library",
    description: "Main library, reading rooms and group study rooms.",
  },
  {
    id: "uni-dept-student-services",
    vertical: "universities",
    name: "Student services",
    departmentType: "student-services",
    description: "Admissions, registrar, student affairs, counselling and student lounge.",
  },
  {
    id: "uni-dept-administration",
    vertical: "universities",
    name: "University administration",
    departmentType: "administrative",
    description: "Administration, finance, human resources and IT.",
  },
  {
    id: "uni-dept-facilities",
    vertical: "universities",
    name: "Facilities & campus services",
    departmentType: "support",
    description: "Plant, engineering, security, cleaning, stores, reprographics, AV, IT server, prayer and restrooms.",
  },
];
