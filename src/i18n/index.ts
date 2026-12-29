import type { ErrorCode } from "@/domain/errors";
import { es } from "./messages/es";

export type MessageTree = { [key: string]: string | MessageTree };

export const DEFAULT_LOCALE = "es";
export const ACTIVE_LOCALE = "es";

type MessageParams = Record<string, string | number>;

// Catálogos aplanados: `errors.companies.name.required` → "El nombre es obligatorio".
const catalogs = new Map<string, Record<string, string>>();

function flattenCatalog(
  tree: MessageTree,
  prefix = "",
  target: Record<string, string> = {},
): Record<string, string> {
  for (const [key, value] of Object.entries(tree)) {
    const fullKey = prefix === "" ? key : `${prefix}.${key}`;
    if (typeof value === "string") {
      target[fullKey] = value;
    } else {
      flattenCatalog(value, fullKey, target);
    }
  }
  return target;
}

export function registerLocale(locale: string, catalog: MessageTree): void {
  catalogs.set(locale, flattenCatalog(catalog));
}

export function hasLocale(locale: string): boolean {
  return catalogs.has(locale);
}

export function hasMessage(locale: string, key: string): boolean {
  const catalog = catalogs.get(locale);
  return catalog !== undefined && typeof catalog[key] === "string" && catalog[key] !== "";
}

registerLocale(DEFAULT_LOCALE, es as unknown as MessageTree);

function interpolate(
  template: string,
  key: string,
  params?: MessageParams,
): string {
  return template.replace(/\{(\w+)\}/g, (_match, paramName: string) => {
    if (!params || !(paramName in params)) {
      throw new Error(
        `Falta el parámetro "${paramName}" para el mensaje "${key}"`,
      );
    }
    return String(params[paramName]);
  });
}

function resolveTemplate(locale: string, key: string): string {
  const catalog = catalogs.get(locale);
  if (!catalog) {
    throw new Error(`Locale no registrado: "${locale}"`);
  }
  const template = catalog[key];
  if (typeof template !== "string" || template.trim() === "") {
    throw new Error(`Mensaje no encontrado: "${locale}:${key}"`);
  }
  return template;
}

export function t(locale: string, key: string, params?: MessageParams): string {
  return interpolate(resolveTemplate(locale, key), key, params);
}

/**
 * Traduce un mensaje con plural. Busca la categoría de `Intl.PluralRules`
 * (`one`, `other`, …) y cae a `other` si el catálogo no define esa categoría.
 */
export function tPlural(
  locale: string,
  key: string,
  count: number,
  params?: MessageParams,
): string {
  const catalog = catalogs.get(locale);
  if (!catalog) {
    throw new Error(`Locale no registrado: "${locale}"`);
  }
  const category = new Intl.PluralRules(locale).select(count);
  const candidateKeys = [`${key}.${category}`, `${key}.other`];
  for (const candidateKey of candidateKeys) {
    const template = catalog[candidateKey];
    if (typeof template === "string" && template.trim() !== "") {
      return interpolate(template, candidateKey, { ...params, count });
    }
  }
  throw new Error(`Mensaje plural no encontrado: "${locale}:${key}"`);
}

export function errorMessage(
  locale: string,
  code: ErrorCode,
  params?: MessageParams,
): string {
  return t(locale, `errors.${code}`, params);
}

export function formatDate(
  locale: string,
  value: Date | null | undefined,
  options?: Intl.DateTimeFormatOptions,
): string {
  if (value === null || value === undefined) {
    return t(locale, "common.emptyValue");
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return t(locale, "common.emptyValue");
  }
  return new Intl.DateTimeFormat(
    locale,
    options ?? { dateStyle: "medium", timeStyle: "short" },
  ).format(date);
}

export function formatNumber(
  locale: string,
  value: number,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}
