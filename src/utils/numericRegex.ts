const numericRegex = /[+-]?([0-9]*[.])?[0-9]+/;

/**
 * Extracts the first numeric token from a value, or returns null if none is present.
 */
export function parseNumericValue(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (value == null) {
    return null;
  }
  const match = String(value).match(numericRegex);
  if (!match) {
    return null;
  }
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

export default numericRegex;
