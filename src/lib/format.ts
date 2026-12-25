const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBn(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function toEnDigits(value: string): string {
  return String(value).replace(/[০-৯]/g, (d) =>
    String(BN_DIGITS.indexOf(d))
  );
}

/**
 * Normalizes a Bangladeshi mobile number (accepts Bengali/English digits,
 * spaces, dashes, and optional +88 / 88 prefix) into canonical 11-digit form.
 */
export function normalizeBdPhone(raw: string): string {
  const ascii = toEnDigits(String(raw || "")).replace(/[\s\-()]+/g, "");
  return ascii.replace(/^\+?88(?=01)/, "");
}
