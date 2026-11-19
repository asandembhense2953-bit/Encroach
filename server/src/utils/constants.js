const PROVINCES = [
  'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo',
  'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape',
];

// Higher number = higher qualification
const LEVELS = {
  national_certificate: { rank: 1, label: 'National Certificate' },
  diploma: { rank: 2, label: 'Diploma' },
  degree: { rank: 3, label: 'Degree' },
  honours: { rank: 4, label: 'Honours degree' },
  masters: { rank: 5, label: "Master's degree" },
  doctorate: { rank: 6, label: 'Doctorate' },
};
const levelLabelByRank = (rank) =>
  Object.values(LEVELS).find((l) => l.rank === rank)?.label || 'Unknown';

const MANDATORY_DOCS = ['id_copy', 'matric_certificate'];
const DOC_TYPES = ['id_copy', 'matric_certificate', 'qualification_certificate', 'other'];
const DOC_LABELS = {
  id_copy: 'Certified copy of ID',
  matric_certificate: 'Certified copy of matric certificate',
  qualification_certificate: 'Qualification certificate',
  other: 'Other supporting document',
};

module.exports = { PROVINCES, LEVELS, levelLabelByRank, MANDATORY_DOCS, DOC_TYPES, DOC_LABELS };
