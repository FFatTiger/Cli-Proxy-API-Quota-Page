export const normalizeFraction = (val: unknown) => {
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    if (val.includes("%")) return parseFloat(val) / 100;
    return parseFloat(val);
  }
  return 0;
};
