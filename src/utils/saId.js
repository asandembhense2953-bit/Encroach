// Reads a South African ID number. Returns { valid: false, reason } or the details.
export function parseSaId(input) {
  const id = String(input ?? "").replace(/\s/g, "");
  if (!/^\d{13}$/.test(id)) return { valid: false, reason: "An ID number has 13 digits." };

  // Checksum (Luhn)
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    let d = Number(id[12 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  if (sum % 10 !== 0) return { valid: false, reason: "This ID number is not valid." };

  // Date of birth: the ID only has 2 digits for the year, so pick the century that is not in the future.
  const yy = Number(id.slice(0, 2));
  const month = Number(id.slice(2, 4));
  const day = Number(id.slice(4, 6));
  const thisYear = new Date().getFullYear();
  let year = 2000 + yy;
  if (year > thisYear) year -= 100;

  const dob = new Date(year, month - 1, day);
  if (dob.getFullYear() !== year || dob.getMonth() !== month - 1 || dob.getDate() !== day) {
    return { valid: false, reason: "The date of birth in this ID number is not valid." };
  }

  return {
    valid: true,
    dateOfBirth: dob,
    gender: Number(id.slice(6, 10)) >= 5000 ? "Male" : "Female",
    citizenship: id[10] === "0" ? "South African citizen" : "Permanent resident",
  };
}