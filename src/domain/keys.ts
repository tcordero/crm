import { createHash } from "node:crypto";

/**
 * Clave activa única: hash SHA-256 de la clave normalizada en minúsculas.
 * El hash evita depender de la colación del motor y no pliega acentos.
 */
export function activeKey(normalizedLowerValue: string): string {
  return createHash("sha256")
    .update(normalizedLowerValue.toLowerCase(), "utf8")
    .digest("hex");
}
