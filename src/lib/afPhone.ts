/** Afghanistan mobile: local `0` + 9 digits or `+93` + 9 digits. */
export const AF_PHONE_REGEX = /^(?:\+93\d{9}|0\d{9})$/;

export function keepPhoneChars(value: string): string {
  const cleaned = value.replace(/[^\d+]/g, "");
  const digits = cleaned.replace(/\+/g, "");
  return `${cleaned.startsWith("+") ? "+" : ""}${digits}`;
}

export function isAfPhoneNumber(value: string): boolean {
  return AF_PHONE_REGEX.test(value.trim());
}

export const AF_PHONE_HINT = "Use 0701234567 or +93701234567.";