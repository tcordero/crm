import { describe, expect, it } from "vitest";
import { ALL_ERROR_CODES, type ErrorCode } from "@/domain/errors";
import {
  ACTIVE_LOCALE,
  DEFAULT_LOCALE,
  errorMessage,
  formatDate,
  formatNumber,
  hasLocale,
  registerLocale,
  t,
  tPlural,
} from "@/i18n";

const EXPECTED_ERROR_MESSAGES: Record<ErrorCode, string> = {
  "companies.name.required": "El nombre es obligatorio",
  "companies.name.tooLong": "El nombre no puede superar los 100 caracteres",
  "companies.name.duplicate": "Ya existe una empresa con ese nombre",
  "companies.domain.invalid": "El dominio no es válido",
  "companies.domain.duplicate": "Ya existe una empresa con ese dominio",
  "companies.notes.tooLong": "Las notas no pueden superar los 2000 caracteres",
  "companies.notFound": "Empresa no encontrada",
  "contacts.name.required": "El nombre es obligatorio",
  "contacts.name.tooLong": "El nombre no puede superar los 100 caracteres",
  "contacts.email.required": "El email es obligatorio",
  "contacts.email.tooLong": "El email no puede superar los 254 caracteres",
  "contacts.email.invalid": "El email no es válido",
  "contacts.email.duplicate": "Ya existe un contacto con ese email",
  "contacts.phone.tooLong": "El teléfono no puede superar los 30 caracteres",
  "contacts.phone.invalidChars":
    "El teléfono solo puede contener números, espacios, guiones y paréntesis",
  "contacts.phone.invalidDigits":
    "El teléfono debe contener entre 5 y 15 dígitos",
  "contacts.jobTitle.tooLong": "El cargo no puede superar los 100 caracteres",
  "contacts.notes.tooLong": "Las notas no pueden superar los 2000 caracteres",
  "contacts.company.notFound": "La empresa seleccionada no existe",
  "contacts.notFound": "Contacto no encontrado",
};

describe("base i18n", () => {
  it("activa español como locale por defecto y único visible", () => {
    expect(DEFAULT_LOCALE).toBe("es");
    expect(ACTIVE_LOCALE).toBe("es");
    expect(hasLocale("es")).toBe(true);
    expect(hasLocale("locale-inexistente")).toBe(false);
  });

  it("tiene mensaje en español para todos los códigos de error de dominio", () => {
    for (const code of ALL_ERROR_CODES) {
      expect(EXPECTED_ERROR_MESSAGES[code]).toBeTruthy();
      expect(errorMessage("es", code)).toBe(EXPECTED_ERROR_MESSAGES[code]);
    }
    expect(new Set(ALL_ERROR_CODES).size).toBe(ALL_ERROR_CODES.length);
  });

  it("interpola parámetros desde el catálogo", () => {
    expect(
      t("es", "companies.delete.withoutContacts", { name: "Acme" }),
    ).toBe("Se eliminará Acme. Esta acción no se puede deshacer.");
    expect(
      t("es", "common.pagination.pageInfo", { page: 2, totalPages: 5 }),
    ).toBe("Página 2 de 5");
  });

  it("falla de forma explícita si falta un mensaje, un locale o un parámetro", () => {
    expect(() => t("es", "common.no.existe")).toThrow(/Mensaje no encontrado/);
    expect(() => t("locale-inexistente", "common.appName")).toThrow(
      /Locale no registrado/,
    );
    expect(() =>
      t("es", "companies.delete.withoutContacts"),
    ).toThrow(/Falta el parámetro/);
  });

  it("resuelve plurales en español con Intl.PluralRules", () => {
    expect(
      tPlural("es", "companies.delete.withContacts", 1, { name: "Acme" }),
    ).toBe("Se eliminará Acme. 1 contacto quedará sin empresa.");
    expect(
      tPlural("es", "companies.delete.withContacts", 2, { name: "Acme" }),
    ).toBe("Se eliminará Acme. 2 contactos quedarán sin empresa.");
    expect(
      tPlural("es", "companies.delete.withContacts", 0, { name: "Acme" }),
    ).toBe("Se eliminará Acme. 0 contactos quedarán sin empresa.");
  });

  it("permite registrar otro locale sin tocar dominio ni componentes", () => {
    registerLocale("en", {
      greeting: { hello: "Hello {name}" },
      items: { one: "{count} item", other: "{count} items" },
    });

    expect(hasLocale("en")).toBe(true);
    expect(t("en", "greeting.hello", { name: "Ana" })).toBe("Hello Ana");
    expect(tPlural("en", "items", 1)).toBe("1 item");
    expect(tPlural("en", "items", 2)).toBe("2 items");
  });

  it("formatea fechas y números con Intl según el locale activo", () => {
    const date = new Date(Date.UTC(2026, 0, 15, 12, 30, 0));
    const options: Intl.DateTimeFormatOptions = {
      dateStyle: "medium",
      timeStyle: "short",
    };

    expect(formatDate("es", date)).toBe(
      new Intl.DateTimeFormat("es", options).format(date),
    );
    expect(formatDate("en", date)).toBe(
      new Intl.DateTimeFormat("en", options).format(date),
    );
    expect(formatDate("es", null)).toBe("—");
    expect(formatDate("es", new Date(Number.NaN))).toBe("—");

    expect(formatNumber("es", 1234.5)).toBe(
      new Intl.NumberFormat("es").format(1234.5),
    );
    expect(formatNumber("en", 1234.5)).toBe(
      new Intl.NumberFormat("en").format(1234.5),
    );
  });
});
