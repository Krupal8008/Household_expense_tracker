// Shows an amount like "₹8,000.00" (the API sends amounts as strings such as "8000.00").
// "en-IN" gives Indian digit grouping, e.g. 1,00,000.00
export function formatMoney(value) {
  const number = Number(value);
  if (value === null || value === undefined || value === "" || !Number.isFinite(number)) {
    return "₹0.00";
  }
  return (
    "₹" +
    number.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}
 