import { describe, expect, it } from "vitest";
import { validateContactInput } from "@/domain/contacts";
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

describe("dominio de contactos", () => {
  it("normaliza un alta completa y deja los opcionales vacíos en null", () => {
    const result = validateContactInput({
      name: "  Ana   Pérez  ",
      email: "  Ana@Ejemplo.COM ",
      phone: "  (55) 1234-5678  ",
      jobTitle: "  Directora de compras  ",
      notes: "   ",
      companyId: "  empresa-1  ",
    });

    expect(result).toEqual({
      ok: true,
      value: {
        name: "Ana Pérez",
        email: "ana@ejemplo.com",
        phone: "(55) 1234-5678",
        jobTitle: "Directora de compras",
        notes: null,
        companyId: "empresa-1",
      },
    });
  });

  it("acepta un alta mínima con solo nombre y email", () => {
    const result = validateContactInput({
      name: "Ana Pérez",
      email: "ana@ejemplo.com",
    });

    expect(result).toEqual({
      ok: true,
      value: {
        name: "Ana Pérez",
        email: "ana@ejemplo.com",
        phone: null,
        jobTitle: null,
        notes: null,
        companyId: null,
      },
    });
  });

  it("valida el nombre obligatorio y su longitud máxima", () => {
    expectFieldError(
      validateContactInput({ name: "   ", email: "ana@ejemplo.com" }),
      "name",
      "contacts.name.required",
    );
    expectFieldError(
      validateContactInput({
        name: "a".repeat(101),
        email: "ana@ejemplo.com",
      }),
      "name",
      "contacts.name.tooLong",
    );
  });

  it.each([
    ["ana@ejemplo.com", "ana@ejemplo.com"],
    ["  ANA@EJEMPLO.COM ", "ana@ejemplo.com"],
    ["ana+etiqueta@sub.ejemplo.es", "ana+etiqueta@sub.ejemplo.es"],
  ])("acepta el email %j y lo normaliza a %s", (input, expected) => {
    const result = validateContactInput({ name: "Ana", email: input });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.email).toBe(expected);
    }
  });

  it.each([
    ["ana@"],
    ["ana.ejemplo.com"],
    ["ana @ejemplo.com"],
    ["@ejemplo.com"],
    ["ana@ejemplo"],
    ["ana@ejemplo.c"],
    ["ana@@ejemplo.com"],
    ["ana@ejemplo..com"],
    ["ana@-ejemplo.com"],
  ])("rechaza el email inválido %j", (email) => {
    expectFieldError(
      validateContactInput({ name: "Ana", email }),
      "email",
      "contacts.email.invalid",
    );
  });

  it("exige email y limita su longitud a 254 caracteres", () => {
    expectFieldError(
      validateContactInput({ name: "Ana", email: "   " }),
      "email",
      "contacts.email.required",
    );

    const atLimit = `${"a".repeat(242)}@ejemplo.com`;
    expect(atLimit).toHaveLength(254);
    expect(
      validateContactInput({ name: "Ana", email: atLimit }).ok,
    ).toBe(true);

    expectFieldError(
      validateContactInput({
        name: "Ana",
        email: `${"a".repeat(243)}@ejemplo.com`,
      }),
      "email",
      "contacts.email.tooLong",
    );
  });

  it.each([
    "(55) 1234-5678",
    "55 1234 5678",
    "5512345678",
    "12345",
    "123456789012345",
  ])("acepta el teléfono válido %j", (phone) => {
    const result = validateContactInput({
      name: "Ana",
      email: "ana@ejemplo.com",
      phone,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.phone).toBe(phone);
    }
  });

  it("convierte teléfono vacío en null", () => {
    const result = validateContactInput({
      name: "Ana",
      email: "ana@ejemplo.com",
      phone: "   ",
    });
    expect(result.ok && result.value.phone).toBeNull();
  });

  it.each([
    ["55-ABCD"],
    ["+55 1234 5678"],
    ["55.1234.5678"],
    ["55_1234"],
    ["55/1234"],
  ])("rechaza caracteres no permitidos en teléfono %j", (phone) => {
    expectFieldError(
      validateContactInput({ name: "Ana", email: "ana@ejemplo.com", phone }),
      "phone",
      "contacts.phone.invalidChars",
    );
  });

  it.each([["1234"], ["1234567890123456"], ["---"], ["() -"]])(
    "rechaza cantidad de dígitos inválida en teléfono %j",
    (phone) => {
      expectFieldError(
        validateContactInput({ name: "Ana", email: "ana@ejemplo.com", phone }),
        "phone",
        "contacts.phone.invalidDigits",
      );
    },
  );

  it("rechaza teléfono de más de 30 caracteres", () => {
    const phone = `${"1".repeat(16)}${"-".repeat(15)}`;
    expect(phone).toHaveLength(31);
    expectFieldError(
      validateContactInput({ name: "Ana", email: "ana@ejemplo.com", phone }),
      "phone",
      "contacts.phone.tooLong",
    );
  });

  it("valida cargo y notas opcionales", () => {
    const blanks = validateContactInput({
      name: "Ana",
      email: "ana@ejemplo.com",
      jobTitle: "   ",
      notes: "   ",
    });
    expect(blanks.ok).toBe(true);
    if (blanks.ok) {
      expect(blanks.value.jobTitle).toBeNull();
      expect(blanks.value.notes).toBeNull();
    }

    expectFieldError(
      validateContactInput({
        name: "Ana",
        email: "ana@ejemplo.com",
        jobTitle: "c".repeat(101),
      }),
      "jobTitle",
      "contacts.jobTitle.tooLong",
    );

    expectFieldError(
      validateContactInput({
        name: "Ana",
        email: "ana@ejemplo.com",
        notes: "n".repeat(2001),
      }),
      "notes",
      "contacts.notes.tooLong",
    );

    expect(
      validateContactInput({
        name: "Ana",
        email: "ana@ejemplo.com",
        notes: "😀".repeat(2000),
      }).ok,
    ).toBe(true);
  });
});
