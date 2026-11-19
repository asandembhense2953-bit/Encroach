// South African ID number: YYMMDD SSSS C A Z (13 digits, Luhn check digit)
function isValidSaId(value) {
  if (!/^\d{13}$/.test(value)) return false;
  const yy = Number(value.slice(0, 2));
  const mm = Number(value.slice(2, 4));
  const dd = Number(value.slice(4, 6));
  const year = yy + (yy > new Date().getFullYear() % 100 ? 1900 : 2000);
  const d = new Date(Date.UTC(year, mm - 1, dd));
  if (d.getUTCMonth() !== mm - 1 || d.getUTCDate() !== dd) return false;
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    let n = Number(value[12 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}
const maskId = (v) => (v ? `${v.slice(0, 6)}*****${v.slice(-2)}` : v);
module.exports = { isValidSaId, maskId };
