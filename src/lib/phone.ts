/**
 * Normalizes Bangladeshi (01XXXXXXXXX / 8801XXXXXXXXX / +8801XXXXXXXXX) and
 * international E.164 phone numbers into a canonical string for reliable lookup.
 * Returns null when the input is not a valid phone number.
 */
export function normalizePhoneNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/[\s\-().]/g, "");
  if (!cleaned) return null;

  // Bangladeshi local mobile format: 01[3-9]XXXXXXXX (11 digits) -> +8801...
  if (/^01[3-9]\d{8}$/.test(cleaned)) {
    return `+88${cleaned}`;
  }
  // Bangladeshi without plus: 8801[3-9]XXXXXXXX -> +8801...
  if (/^8801[3-9]\d{8}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  // Standard international E.164 format: + followed by 8 to 15 digits
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

/**
 * Generates a short human-readable invite code for user groups.
 */
export function generateGroupInviteCode(prefix = "OT"): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `${prefix}-${code}`;
}
