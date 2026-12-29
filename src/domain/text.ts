export const LIMITS = {
  name: 100,
  domain: 253,
  notes: 2000,
  email: 254,
  phone: 30,
  phoneDigitsMin: 5,
  phoneDigitsMax: 15,
  jobTitle: 100,
} as const;

/** Recorta extremos y colapsa cualquier secuencia de espacios internos a uno solo. */
export function normalizeWhitespace(value: string | null | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

/** Cuenta caracteres Unicode (puntos de código), no unidades UTF-16. */
export function charLength(value: string): number {
  return Array.from(value).length;
}

/** Recorta extremos; un texto vacío o solo con espacios se convierte en `null`. */
export function normalizeOptionalText(
  value: string | null | undefined,
): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed === "" ? null : trimmed;
}
