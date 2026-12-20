// All amounts are stored and passed around as integer kobo (₦1 = 100 kobo).
// Convert to naira only at the moment of display.
const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

export function formatNaira(kobo: number) {
  return naira.format(Math.round(kobo) / 100);
}
