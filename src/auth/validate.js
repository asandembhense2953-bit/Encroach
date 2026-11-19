// Shared form checks. Each returns an error message, or an empty string when the value is fine.
// They follow the same rules as the backend, which checks everything again.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^(\+27|0)\d{9}$/;

export const cleanPhone = (v) => v.replace(/[\s-]/g, "");
export const checkName = (v, label) => (v.trim().length >= 2 ? "" : `${label} is required.`);
export const checkEmail = (v) => (EMAIL.test(v.trim()) ? "" : "Enter a valid email address.");
export const checkPhone = (v) => (PHONE.test(cleanPhone(v.trim())) ? "" : "Enter a South African cellphone number, for example 082 123 4567.");
export const checkPassword = (v) => {
  if (v.length < 8) return "Your password must have at least 8 characters.";
  if (!/[a-z]/.test(v) || !/[A-Z]/.test(v) || !/\d/.test(v)) return "Use a capital letter, a small letter and a number.";
  return "";
};

// South African ID number: 13 digits, real date, valid check digit
export function checkSaId(value) {
  const v = value.trim();
  if (!/^\d{13}$/.test(v)) return "Enter your 13 digit ID number.";
  const yy = Number(v.slice(0, 2));
  const mm = Number(v.slice(2, 4));
  const dd = Number(v.slice(4, 6));
  const year = yy + (yy > new Date().getFullYear() % 100 ? 1900 : 2000);
  const d = new Date(Date.UTC(year, mm - 1, dd));
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    let n = Number(v[12 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  if (d.getUTCMonth() !== mm - 1 || d.getUTCDate() !== dd || sum % 10 !== 0) return "That ID number is not valid. Check it and try again.";
  return "";
}
