// Turns whatever shape of error Django sent into one readable line:
//   "text"                               (a plain string)
//   ["You already belong..."]            (a list)
//   { detail: "..." }                    (permission and protected-delete errors)
//   { house_name: ["This field..."] }    (per-field validation errors)
export function formatErrors(data) {
  if (!data) return "Something went wrong. Please try again.";
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.join(" ");
  if (data.detail) return data.detail;
  return Object.entries(data)
    .map(([field, messages]) => `${field}: ${[].concat(messages).join(" ")}`)
    .join(" | ");
}