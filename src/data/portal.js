export const PROVINCES = [
  "Eastern Cape", "Free State", "Gauteng", "KwaZulu-Natal", "Limpopo",
  "Mpumalanga", "Northern Cape", "North West", "Western Cape",
];

export const INSTITUTION_TYPES = {
  university: "University",
  university_of_technology: "University of Technology",
  private_college: "Private college",
  tvet_college: "TVET college",
};

export const PROGRAM_TYPES = { internship: "Internship", learnership: "Learnership", skills_programme: "Skills programme" };

export const LEVELS = {
  national_certificate: "National Certificate",
  diploma: "Diploma",
  degree: "Degree",
  honours: "Honours degree",
  masters: "Master's degree",
  doctorate: "Doctorate",
};

export const STATUS_LABELS = {
  submitted: "Submitted",
  under_review: "Under review",
  accepted: "Accepted",
  rejected: "Not successful",
};

export const DOC_LABELS = {
  id_copy: "Certified copy of ID",
  matric_certificate: "Certified copy of matric certificate",
  qualification_certificate: "Qualification certificate (optional)",
  other: "Other supporting document (optional)",
};

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" }) : "";
