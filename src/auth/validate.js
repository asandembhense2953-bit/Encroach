// Shared form checks. Each returns an error message, or an empty string when the value is fine.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ]{9,15}$/;

export const checkName = (v, label) => (v.trim() ? "" : `${label} is required.`);
export const checkEmail = (v) => (EMAIL.test(v.trim()) ? "" : "Enter a valid email address.");
export const checkPhone = (v) => (PHONE.test(v.trim()) ? "" : "Enter a valid cellphone number, for example 082 123 4567.");
export const checkPassword = (v) => (v.length >= 8 ? "" : "Your password must have at least 8 characters.");
