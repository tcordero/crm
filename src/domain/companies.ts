import type { DomainError, ValidationResult } from "./errors";
import {
  LIMITS,
  charLength,
  normalizeOptionalText,
  normalizeWhitespace,
} from "./text";

export interface CompanyInput {
  name?: string | null;
  domain?: string | null;
  notes?: string | null;
}

export interface CompanyValues {
  name: string;
  domain: string | null;
  notes: string | null;
}

export type DomainNormalization =
  | { ok: true; value: string | null }
  | { ok: false; code: "companies.domain.invalid" };

const LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const TLD_PATTERN = /^[a-z]{2,}$/;
const PORT_PATTERN = /^\d{1,5}$/;

/**
 * Normaliza un dominio al host (`acme.com`) o devuelve `null` si viene vacío.
 * Acepta esquema http(s), `www.` inicial, puerto, ruta, query y `/` final.
 */
export function normalizeCompanyDomain(
  rawInput: string | null | undefined,
): DomainNormalization {
  const invalid: DomainNormalization = {
    ok: false,
    code: "companies.domain.invalid",
  };

  let rest = (rawInput ?? "").trim().toLowerCase();
  if (rest === "") {
    return { ok: true, value: null };
  }

  if (rest.startsWith("http://")) {
    rest = rest.slice("http://".length);
  } else if (rest.startsWith("https://")) {
    rest = rest.slice("https://".length);
  } else if (rest.includes("://")) {
    return invalid;
  }

  if (/\s/.test(rest)) {
    return invalid;
  }

  // Descarta ruta, query y fragmento.
  const pathSeparator = rest.search(/[/?#]/);
  if (pathSeparator !== -1) {
    rest = rest.slice(0, pathSeparator);
  }

  if (rest === "" || rest.includes("@")) {
    return invalid;
  }

  // Descarta puerto numérico válido.
  const colon = rest.indexOf(":");
  if (colon !== -1) {
    const port = rest.slice(colon + 1);
    if (
      !PORT_PATTERN.test(port) ||
      rest.indexOf(":", colon + 1) !== -1 ||
      Number(port) < 1 ||
      Number(port) > 65535
    ) {
      return invalid;
    }
    rest = rest.slice(0, colon);
  }

  if (rest.startsWith("www.")) {
    rest = rest.slice("www.".length);
  }

  if (rest === "" || rest.length > LIMITS.domain || !rest.includes(".")) {
    return invalid;
  }

  const labels = rest.split(".");
  if (labels.some((label) => !LABEL_PATTERN.test(label))) {
    return invalid;
  }

  const tld = labels[labels.length - 1];
  if (!TLD_PATTERN.test(tld)) {
    return invalid;
  }

  return { ok: true, value: rest };
}

export function validateCompanyInput(
  input: CompanyInput,
): ValidationResult<CompanyValues> {
  const errors: DomainError[] = [];

  const name = normalizeWhitespace(input.name);
  if (name === "") {
    errors.push({ field: "name", code: "companies.name.required" });
  } else if (charLength(name) > LIMITS.name) {
    errors.push({ field: "name", code: "companies.name.tooLong" });
  }

  const domainResult = normalizeCompanyDomain(input.domain);
  if (!domainResult.ok) {
    errors.push({ field: "domain", code: domainResult.code });
  }

  const notes = normalizeOptionalText(input.notes);
  if (notes !== null && charLength(notes) > LIMITS.notes) {
    errors.push({ field: "notes", code: "companies.notes.tooLong" });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      name,
      domain: domainResult.ok ? domainResult.value : null,
      notes,
    },
  };
}
