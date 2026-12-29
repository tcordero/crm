/**
 * Orden alfabético portable en locale `es`, independiente de la colación
 * configurada en el motor de base de datos.
 */
const nameCollator = new Intl.Collator("es", { sensitivity: "base" });

function compareIds(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function sortCompaniesByName<T extends { name: string; id: string }>(
  items: readonly T[],
): T[] {
  return [...items].sort(
    (a, b) =>
      nameCollator.compare(a.name, b.name) || compareIds(a.id, b.id),
  );
}

export function sortContactsByName<
  T extends { name: string; createdAt: Date; id: string },
>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) =>
      nameCollator.compare(a.name, b.name) ||
      a.createdAt.getTime() - b.createdAt.getTime() ||
      compareIds(a.id, b.id),
  );
}
