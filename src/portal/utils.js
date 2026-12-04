// "Asa Mbhense" -> "AM"
export const initials = (user) => `${user.name?.[0] ?? ""}${user.surname?.[0] ?? ""}`.toUpperCase();

// "0001015000084" -> "000101 5000 084"
export const formatId = (id) => id.replace(/^(\d{6})(\d{4})(\d{3})$/, "$1 $2 $3");

// "2000-01-01" -> "01 Jan 2000"
export function formatDate(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

// "2026-11-17T09:32:00" -> "17 Nov 2026, 09:32"
export function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
}