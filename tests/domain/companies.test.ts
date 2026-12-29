import { describe, expect, it } from "vitest";
import {
  normalizeCompanyDomain,
  validateCompanyInput,
} from "@/domain/companies";
import type { DomainError, ValidationResult } from "@/domain/errors";

function expectFieldError(
  result: ValidationResult<unknown>,
  field: DomainError["field"],
  code: DomainError["code"],
) {
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.errors).toContainEqual(expect.objectContaining({ field, code }));
  }
}

describe("dominio de empresas", () => {
  it("normaliza nombre, dominio y notas en un alta válida", () => {
    const result = validateCompanyInput({
      name: "  Acme   Corp  ",
      domain: "https://www.Acme.com/",
      notes: "  Cliente clave  ",
    });

    expect(result).toEqual({
      ok: true,
      value: {
        name: "Acme Corp",
        domain: "acme.com",
        notes: "Cliente clave",
      },
    });
  });

  it.each([
    ["https://www.Acme.com/", "acme.com"],
    ["Acme.com", "acme.com"],
    ["HTTP://WWW.EJEMPLO.COM:8080/ruta?x=1#frag", "ejemplo.com"],
    ["  ejemplo.com/  ", "ejemplo.com"],
    ["sub.ejemplo.co.uk", "sub.ejemplo.co.uk"],
    ["acme.com:443", "acme.com"],
  ])("normaliza el dominio %s a %s", (input, expected) => {
    expect(normalizeCompanyDomain(input)).toEqual({
      ok: true,
      value: expected,
    });
  });

  it.each([[""], ["   "]])(
    "convierte el dominio vacío %j en null",
    (input) => {
      expect(normalizeCompanyDomain(input)).toEqual({ ok: true, value: null });
    },
  );

  it.each([
    "acme",
    "http://",
    "acme..com",
    "no es dominio",
    "ftp://acme.com",
    "https://user@acme.com",
    "-acme.com",
    "acme-.com",
    "acme.c",
    "acme.com:abc",
    "acme.com:70000",
    "acme.com.",
    `${"a".repeat(64)}.com`,
    `${"a".repeat(63)}.${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(63)}.com`,
  ])("rechaza el dominio inválido %s", (input) => {
    expect(normalizeCompanyDomain(input)).toEqual({
      ok: false,
      code: "companies.domain.invalid",
    });
  });

  it("exige nombre y rechaza más de 100 caracteres", () => {
    expectFieldError(
      validateCompanyInput({ name: "   \t\n " }),
      "name",
      "companies.name.required",
    );
    expectFieldError(
      validateCompanyInput({ name: "a".repeat(101) }),
      "name",
      "companies.name.tooLong",
    );
  });

  it("cuenta caracteres Unicode (puntos de código) para el límite de nombre", () => {
    const result = validateCompanyInput({ name: "😀".repeat(100) });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(Array.from(result.value.name)).toHaveLength(100);
    }

    expectFieldError(
      validateCompanyInput({ name: "😀".repeat(101) }),
      "name",
      "companies.name.tooLong",
    );
  });

  it("acepta notas vacías como null y rechaza más de 2000 caracteres", () => {
    const blank = validateCompanyInput({ name: "Acme", notes: "   " });
    expect(blank.ok && blank.value.notes).toBeNull();

    expectFieldError(
      validateCompanyInput({ name: "Acme", notes: "n".repeat(2001) }),
      "notes",
      "companies.notes.tooLong",
    );
  });

  it("acumula todos los errores de campos en una sola validación", () => {
    const result = validateCompanyInput({
      name: "",
      domain: "no es dominio",
      notes: "n".repeat(2001),
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.code).sort()).toEqual([
        "companies.domain.invalid",
        "companies.name.required",
        "companies.notes.tooLong",
      ]);
    }
  });
});
