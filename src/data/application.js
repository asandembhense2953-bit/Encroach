// Sample application data for the portal. When the backend exists, replace this with a fetch().
export const STAGES = ["Profile Complete", "Documents Pending", "Review", "Final Decision"];

export const DEMO_APPLICATION = {
  type: "Internship",
  intakeYear: 2027,
  reference: "APP-2027-01482",
  stage: 2, // 1 = profile, 2 = documents, 3 = review, 4 = final decision
  locked: true,
  documents: [
    { id: "id", name: "Certified ID copy", uploaded: true },
    { id: "cv", name: "Curriculum Vitae", uploaded: true },
    { id: "results", name: "Academic results", uploaded: false },
    { id: "letter", name: "Motivation letter", uploaded: false },
    { id: "wil", name: "Work-integrated learning letter", uploaded: false },
  ],
};