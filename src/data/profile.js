// Sample profile data. Replace with real data when the database provides it.
export const DEMO_PROFILE = {
  idNumber: "0001015000084", // made up, but it passes the ID checksum
  mobile: "071 123 4567",
  alternateNumber: "072 765 4321",
  town: "Durban, South Africa",
  residential: ["123 Smith Street", "Umbilo, Durban", "4001"],
  postal: ["P.O. Box 9876", "Durban, 4000"],
  country: "South Africa",
  idDocumentType: "South African ID",
  idExpiry: "2030-12-31",
  qualifications: [
    { label: "Matric", value: "Completed – 2016" },
    { label: "Diploma", value: "Not Applicable" },
    { label: "Degree", value: "BSc Computer Science – 2021" },
  ],
  status: { label: "In Progress", lastUpdated: "2026-11-17T09:32:00" },
};