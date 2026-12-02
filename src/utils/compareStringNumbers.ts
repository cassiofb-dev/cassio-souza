import { parseNumericValue } from "./numericRegex";

/**
 * Extracts numbers from two values and compares them numerically.
 */
const compareStringNumbers = (a: unknown, b: unknown): number => {
  const x = parseNumericValue(a) ?? 0;
  const y = parseNumericValue(b) ?? 0;

  return x - y;
};

export default compareStringNumbers;
