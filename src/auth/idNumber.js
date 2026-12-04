// Reads a South African ID number (13 digits). Everything is worked out from the number itself,
// so it can say the number is well formed, not that it belongs to the person.

const pad = (n) => String(n).padStart(2, "0");

export function parseSouthAfricanId(input) {
  const id = String(input).replace(/\s/g, "");
  if (!/^\d{13}$/.test(id)) return { valid: false, error: "An ID number has 13 digits." };

  // Checksum (Luhn): double every second digit from the right, then the total must end in 0.
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    let digit = Number(id[i]);
    if ((13 - i) % 2 === 0) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  if (sum % 10 !== 0) return { valid: false, error: "This ID number is not valid." };

  // Date of birth. Two-digit years are read as 20xx unless that would be in the future.
  const yy = Number(id.slice(0, 2));
  const month = Number(id.slice(2, 4));
  const day = Number(id.slice(4, 6));
  const build = (year) => new Date(year, month - 1, day);
  let year = 2000 + yy;
  if (build(year) > new Date()) year -= 100;
  const born = build(year);
  if (born.getFullYear() !== year || born.getMonth() !== month - 1 || born.getDate() !== day) {
    return { valid: false, error: "The date of birth in this ID number is not valid." };
  }

  const citizenship = { 0: "South African citizen", 1: "Permanent resident" }[id[10]];
  if (!citizenship) return { valid: false, error: "This ID number is not valid." };

  return {
    valid: true,
    dateOfBirth: `${year}-${pad(month)}-${pad(day)}`,
    gender: Number(id.slice(6, 10)) >= 5000 ? "Male" : "Female",
    citizenship,
  };
}