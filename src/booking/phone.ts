/** Kazakhstan phone helpers: mask "+7 (7xx) xxx-xx-xx" */

/**
 * Up to 10 national digits from any user input.
 * Handles the mask's own "+7" prefix, pasted "+7 701…", "8 701…", "7701…".
 */
export function nationalDigits(input: string): string {
  let s = input.trim();
  if (s.startsWith('+7')) s = s.slice(2);
  let d = s.replace(/\D/g, '');
  // "8 701 …" / "7 701 …" typed or pasted with a trunk/country prefix
  if (d.length === 11 && (d[0] === '8' || d[0] === '7')) d = d.slice(1);
  return d.slice(0, 10);
}

export function formatPhone(input: string): string {
  const d = nationalDigits(input);
  // keep the bare prefix while typing; deleting into it clears the field
  if (!d.length) return input.trim().length >= 4 ? '+7 (' : '';
  let out = '+7 (' + d.slice(0, 3);
  // separators appear only once the next digit exists, so backspace never gets stuck
  if (d.length > 3) out += ') ' + d.slice(3, 6);
  if (d.length > 6) out += '-' + d.slice(6, 8);
  if (d.length > 8) out += '-' + d.slice(8, 10);
  return out;
}

export function toE164(input: string): string {
  return '+7' + nationalDigits(input);
}

export function isValidPhone(input: string): boolean {
  return nationalDigits(input).length === 10;
}
