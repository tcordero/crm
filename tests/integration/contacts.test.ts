import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  deleteCompany,
  createCompany,
  listActiveContactsByCompany,
} from "@/services/companies";
import {
  createContact,
  deleteContact,
  getContact,
  listCompanyOptions,
  listContacts,
  updateContact,
} from "@/services/contacts";
import { cleanDatabase, expectFieldError } from "./helpers";

async function mustCreateCompany(
  input: Parameters<typeof createCompany>[0],
) {
  const result = await createCompany(input);
  if (!result.ok) {
    throw new Error(`No se pudo crear la empresa: ${JSON.stringify(result.errors)}`);
  }
  return result.data;
}

async function mustCreateContact(input: Parameters<typeof createContact>[0]) {
  const result = await createContact(input);
  if (!result.ok) {
    throw new Error(`No se pudo crear el contacto: ${JSON.stringify(result.errors)}`);
  }
  return result.data;
}

beforeEach(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
  await prisma.$disconnect();
});

describe("contactos — alta, normalización y validaciones", () => {
  it("CA-01: alta mínima con solo nombre y email deja el resto en null", async () => {
    const result = await createContact({
      name: "Ana Pérez",
      email: "ana@ejemplo.com",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toMatchObject({
      name: "Ana Pérez",
      email: "ana@ejemplo.com",
      phone: null,
      jobTitle: null,
      companyId: null,
      notes: null,
      company: null,
      deletedAt: null,
    });

    const list = await listContacts();
    expect(list.total).toBe(1);
    expect(list.items[0].id).toBe(result.data.id);

    const detail = await getContact(result.data.id);
    expect(detail?.id).toBe(result.data.id);
  });

  it("CA-02: alta completa normaliza email y conserva el teléfono recortado tal como se ingresó", async () => {
    const company = await mustCreateCompany({ name: "Acme" });
    const result = await createContact({
      name: "  Ana   Pérez ",
      email: "  Ana@Ejemplo.COM ",
      phone: "  (55) 1234-5678  ",
      jobTitle: "  Directora de compras  ",
      notes: "  Hablar por la mañana  ",
      companyId: company.id,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toMatchObject({
      name: "Ana Pérez",
      email: "ana@ejemplo.com",
      phone: "(55) 1234-5678",
      jobTitle: "Directora de compras",
      notes: "Hablar por la mañana",
      companyId: company.id,
    });
    expect(result.data.company?.name).toBe("Acme");

    const companyContacts = await listActiveContactsByCompany(company.id);
    expect(companyContacts.map((contact) => contact.id)).toEqual([
      result.data.id,
    ]);
  });

  it("CA-03: valida nombre obligatorio y longitud, pero permite nombres repetidos", async () => {
    expectFieldError(
      await createContact({ name: "   ", email: "ana@ejemplo.com" }),
      "name",
      "contacts.name.required",
    );
    expectFieldError(
      await createContact({
        name: "a".repeat(101),
        email: "ana@ejemplo.com",
      }),
      "name",
      "contacts.name.tooLong",
    );
    expect(await prisma.contact.count()).toBe(0);

    const first = await createContact({
      name: "Ana",
      email: "ana1@ejemplo.com",
    });
    const second = await createContact({
      name: "Ana",
      email: "ana2@ejemplo.com",
    });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
  });

  it("CA-04: exige email, lo normaliza y valida formato y longitud", async () => {
    expectFieldError(
      await createContact({ name: "Ana", email: "   " }),
      "email",
      "contacts.email.required",
    );

    for (const [index, email] of [
      "ana@",
      "ana.ejemplo.com",
      "ana @ejemplo.com",
      "ana@ejemplo",
      "ana@ejemplo.c",
    ].entries()) {
      const result = await createContact({
        name: `Ana ${index}`,
        email,
      });
      expectFieldError(result, "email", "contacts.email.invalid");
    }

    expectFieldError(
      await createContact({
        name: "Ana",
        email: `${"a".repeat(243)}@ejemplo.com`,
      }),
      "email",
      "contacts.email.tooLong",
    );
    expect(await prisma.contact.count()).toBe(0);

    const normalized = await createContact({
      name: "Ana",
      email: "  Ana@Ejemplo.COM ",
    });
    expect(normalized.ok).toBe(true);
    if (normalized.ok) {
      expect(normalized.data.email).toBe("ana@ejemplo.com");
    }
  });

  it("CA-05: email único entre activos, propio email permitido al editar y reutilizable tras borrar", async () => {
    const ana = await mustCreateContact({
      name: "Ana",
      email: "ana@ejemplo.com",
    });

    expectFieldError(
      await createContact({ name: "Luis", email: "  ANA@Ejemplo.COM " }),
      "email",
      "contacts.email.duplicate",
    );

    const luis = await mustCreateContact({
      name: "Luis",
      email: "luis@ejemplo.com",
    });

    const keepOwn = await updateContact(ana.id, {
      name: "Ana María",
      email: "ANA@ejemplo.com",
    });
    expect(keepOwn.ok).toBe(true);

    expectFieldError(
      await updateContact(luis.id, {
        name: "Luis",
        email: "ana@ejemplo.com",
      }),
      "email",
      "contacts.email.duplicate",
    );

    const deleted = await deleteContact(ana.id);
    expect(deleted.ok).toBe(true);

    const reused = await updateContact(luis.id, {
      name: "Luis",
      email: "ana@ejemplo.com",
    });
    expect(reused.ok).toBe(true);
    if (reused.ok) {
      expect(reused.data.email).toBe("ana@ejemplo.com");
    }

    const recreated = await createContact({
      name: "Ana Nueva",
      email: "luis@ejemplo.com",
    });
    expect(recreated.ok).toBe(true);
  });

  it("CA-06: acepta teléfonos válidos con máscara y rechaza caracteres, dígitos y longitud inválidos", async () => {
    const validPhones = [
      "(55) 1234-5678",
      "55 1234 5678",
      "5512345678",
      "12345",
      "123456789012345",
    ];

    for (const [index, phone] of validPhones.entries()) {
      const result = await createContact({
        name: `Válido ${index}`,
        email: `valido${index}@ejemplo.com`,
        phone: `  ${phone}  `,
      });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.phone).toBe(phone);
      }
    }

    const blank = await createContact({
      name: "Sin teléfono",
      email: "sin-telefono@ejemplo.com",
      phone: "   ",
    });
    expect(blank.ok && blank.data.phone).toBeNull();

    for (const [index, phone] of [
      "55-ABCD",
      "+55 1234 5678",
      "55.1234.5678",
    ].entries()) {
      expectFieldError(
        await createContact({
          name: `Caracteres ${index}`,
          email: `caracteres${index}@ejemplo.com`,
          phone,
        }),
        "phone",
        "contacts.phone.invalidChars",
      );
    }

    for (const [index, phone] of [
      "1234",
      "1234567890123456",
      "---",
    ].entries()) {
      expectFieldError(
        await createContact({
          name: `Dígitos ${index}`,
          email: `digitos${index}@ejemplo.com`,
          phone,
        }),
        "phone",
        "contacts.phone.invalidDigits",
      );
    }

    const tooLongPhone = `${"1".repeat(16)}${"-".repeat(15)}`;
    expect(tooLongPhone).toHaveLength(31);
    expectFieldError(
      await createContact({
        name: "Largo",
        email: "largo@ejemplo.com",
        phone: tooLongPhone,
      }),
      "phone",
      "contacts.phone.tooLong",
    );

    expect(await prisma.contact.count()).toBe(validPhones.length + 1);
  });

  it("CA-07: cargo y notas vacíos se guardan como null y rechazan longitudes máximas", async () => {
    const blanks = await createContact({
      name: "Ana",
      email: "ana@ejemplo.com",
      jobTitle: "   ",
      notes: "   ",
    });
    expect(blanks.ok).toBe(true);
    if (blanks.ok) {
      expect(blanks.data.jobTitle).toBeNull();
      expect(blanks.data.notes).toBeNull();
    }

    expectFieldError(
      await createContact({
        name: "Ana",
        email: "ana2@ejemplo.com",
        jobTitle: "c".repeat(101),
      }),
      "jobTitle",
      "contacts.jobTitle.tooLong",
    );
    expectFieldError(
      await createContact({
        name: "Ana",
        email: "ana3@ejemplo.com",
        notes: "n".repeat(2001),
      }),
      "notes",
      "contacts.notes.tooLong",
    );
    expect(await prisma.contact.count()).toBe(1);
  });
});

describe("contactos — relación con empresa", () => {
  it("CA-08: valida empresa activa, ordena el selector y desasocia al eliminar la empresa", async () => {
    await mustCreateCompany({ name: "Zeta" });
    await mustCreateCompany({ name: "Ábaco" });
    await mustCreateCompany({ name: "Beta" });
    const acme = await mustCreateCompany({ name: "Acme" });

    const brandNew = await createContact({
      name: "Sin empresa válida",
      email: "sin-empresa@ejemplo.com",
      companyId: "empresa-inexistente",
    });
    expectFieldError(brandNew, "companyId", "contacts.company.notFound");
    expect(await prisma.contact.count()).toBe(0);

    const options = await listCompanyOptions();
    expect(options.map((company) => company.name)).toEqual([
      "Ábaco",
      "Acme",
      "Beta",
      "Zeta",
    ]);

    const ana = await mustCreateContact({
      name: "Ana",
      email: "ana@ejemplo.com",
      companyId: acme.id,
    });
    expect(ana.companyId).toBe(acme.id);

    const deletedCompany = await deleteCompany(acme.id);
    expect(deletedCompany.ok).toBe(true);

    const after = await getContact(ana.id);
    expect(after).toMatchObject({
      deletedAt: null,
      companyId: null,
      company: null,
    });
    expect(await listActiveContactsByCompany(acme.id)).toEqual([]);
    expect((await listContacts()).items.map((contact) => contact.id)).toEqual([
      ana.id,
    ]);

    const optionsAfter = await listCompanyOptions();
    expect(optionsAfter.map((company) => company.name)).toEqual([
      "Ábaco",
      "Beta",
      "Zeta",
    ]);

    const withDeletedCompany = await createContact({
      name: "Otra",
      email: "otra@ejemplo.com",
      companyId: acme.id,
    });
    expectFieldError(
      withDeletedCompany,
      "companyId",
      "contacts.company.notFound",
    );

    const beta = await prisma.company.findFirstOrThrow({
      where: { name: "Beta" },
    });
    const reassigned = await updateContact(ana.id, {
      name: "Ana",
      email: "ana@ejemplo.com",
      companyId: beta.id,
    });
    expect(reassigned.ok).toBe(true);
    if (reassigned.ok) {
      expect(reassigned.data.company?.name).toBe("Beta");
    }
  });
});

describe("contactos — listado, orden, búsqueda y paginación", () => {
  it("CA-09: pagina de 20 en 20, ordena con desempate y clampea la página fuera de rango", async () => {
    for (let index = 25; index >= 1; index -= 1) {
      const suffix = String(index).padStart(2, "0");
      await mustCreateContact({
        name: `Contacto ${suffix}`,
        email: `contacto${suffix}@ejemplo.com`,
      });
    }

    const page1 = await listContacts();
    expect(page1.total).toBe(25);
    expect(page1.page).toBe(1);
    expect(page1.totalPages).toBe(2);
    expect(page1.pageSize).toBe(20);
    expect(page1.items).toHaveLength(20);
    expect(page1.items[0].name).toBe("Contacto 01");
    expect(page1.items[19].name).toBe("Contacto 20");

    const page2 = await listContacts({ page: 2 });
    expect(page2.page).toBe(2);
    expect(page2.items).toHaveLength(5);
    expect(page2.items[0].name).toBe("Contacto 21");
    expect(page2.items[4].name).toBe("Contacto 25");

    const outOfRange = await listContacts({ page: 99 });
    expect(outOfRange.page).toBe(2);
    expect(outOfRange.items).toHaveLength(5);
    expect(outOfRange.items[0].name).toBe("Contacto 21");

    const invalidPage = await listContacts({ page: "0" });
    expect(invalidPage.page).toBe(1);
  });

  it("CA-09: ordena con locale es y desempata por createdAt ascendente", async () => {
    await mustCreateContact({ name: "Zeta", email: "zeta@ejemplo.com" });
    await mustCreateContact({ name: "Ábaco", email: "abaco@ejemplo.com" });
    await mustCreateContact({ name: "Beta", email: "beta@ejemplo.com" });

    const ordered = await listContacts();
    expect(ordered.items.map((contact) => contact.name)).toEqual([
      "Ábaco",
      "Beta",
      "Zeta",
    ]);

    const newer = await mustCreateContact({
      name: "Ana",
      email: "ana-nueva@ejemplo.com",
    });
    const older = await mustCreateContact({
      name: "Ana",
      email: "ana-vieja@ejemplo.com",
    });
    await prisma.contact.update({
      where: { id: older.id },
      data: { createdAt: new Date("2026-01-01T00:00:00.000Z") },
    });
    await prisma.contact.update({
      where: { id: newer.id },
      data: { createdAt: new Date("2026-01-02T00:00:00.000Z") },
    });

    const withTies = await listContacts();
    expect(withTies.items.map((contact) => contact.name)).toEqual([
      "Ábaco",
      "Ana",
      "Ana",
      "Beta",
      "Zeta",
    ]);
    const anas = withTies.items.filter((contact) => contact.name === "Ana");
    expect(anas.map((contact) => contact.id)).toEqual([older.id, newer.id]);
  });

  it("CA-09: busca en nombre, email, teléfono, cargo y empresa activa sin distinguir mayúsculas y sin ignorar acentos", async () => {
    const acme = await mustCreateCompany({ name: "Acme" });
    const ana = await mustCreateContact({
      name: "Ana Pérez",
      email: "ana@ejemplo.com",
      phone: "(55) 1234-5678",
      jobTitle: "Directora de Compras",
      companyId: acme.id,
    });
    const alvaro = await mustCreateContact({
      name: "Álvaro Ruiz",
      email: "aruiz@ejemplo.com",
      phone: "55 9876 5432",
      jobTitle: "Analista",
    });
    const luis = await mustCreateContact({
      name: "Luis Gómez",
      email: "luis@globex.io",
      phone: "5512340000",
      jobTitle: "Gerente",
    });
    const borrado = await mustCreateContact({
      name: "Acme Borrado",
      email: "borrado@acme.com",
      phone: "5511111111",
      jobTitle: "Compras",
      companyId: acme.id,
    });
    await deleteContact(borrado.id);

    const byName = await listContacts({ q: "ana pé" });
    expect(byName.items.map((contact) => contact.id)).toEqual([ana.id]);

    const byEmail = await listContacts({ q: "  ANA@EJEMPLO " });
    expect(byEmail.items.map((contact) => contact.id)).toEqual([ana.id]);
    expect(byEmail.query).toBe("ANA@EJEMPLO");

    const byJobTitle = await listContacts({ q: "compras" });
    expect(byJobTitle.items.map((contact) => contact.id)).toEqual([ana.id]);

    const byCompany = await listContacts({ q: "  ACME " });
    expect(byCompany.items.map((contact) => contact.id)).toEqual([ana.id]);

    const byPhone = await listContacts({ q: "1234-5678" });
    expect(byPhone.items.map((contact) => contact.id)).toEqual([ana.id]);

    const byEmailDomain = await listContacts({ q: "GLOBEX" });
    expect(byEmailDomain.items.map((contact) => contact.id)).toEqual([luis.id]);

    const withoutAccent = await listContacts({ q: "alvaro" });
    expect(withoutAccent.total).toBe(0);
    expect(withoutAccent.items).toEqual([]);

    const withAccent = await listContacts({ q: "Álvaro" });
    expect(withAccent.items.map((contact) => contact.id)).toEqual([alvaro.id]);

    const none = await listContacts({ q: "zzz" });
    expect(none.total).toBe(0);
    expect(none.items).toEqual([]);
    expect(none.page).toBe(1);
  });

  it("CA-09: una búsqueda vacía devuelve todos los contactos activos", async () => {
    await mustCreateContact({ name: "Ana", email: "ana@ejemplo.com" });
    await mustCreateContact({ name: "Luis", email: "luis@ejemplo.com" });

    const result = await listContacts({ q: "   " });
    expect(result.total).toBe(2);
    expect(result.query).toBe("");
  });
});

describe("contactos — borrado lógico", () => {
  it("CA-10: elimina lógicamente, oculta el contacto y libera su email", async () => {
    const company = await mustCreateCompany({ name: "Acme" });
    const ana = await mustCreateContact({
      name: "Ana Pérez",
      email: "ana@ejemplo.com",
      companyId: company.id,
    });

    const deleted = await deleteContact(ana.id);
    expect(deleted.ok).toBe(true);
    if (!deleted.ok) return;
    expect(deleted.data.deletedAt).toBeInstanceOf(Date);
    expect(deleted.data.activeEmailKey).toBeNull();

    const raw = await prisma.contact.findUnique({ where: { id: ana.id } });
    expect(raw?.deletedAt).toBeInstanceOf(Date);

    expect(await getContact(ana.id)).toBeNull();
    expect((await listContacts()).total).toBe(0);
    expect(await listActiveContactsByCompany(company.id)).toEqual([]);

    const reused = await createContact({
      name: "Ana Nueva",
      email: "ana@ejemplo.com",
    });
    expect(reused.ok).toBe(true);

    expectFieldError(
      await updateContact(ana.id, { name: "Ana", email: "ana@ejemplo.com" }),
      "form",
      "contacts.notFound",
    );
    expectFieldError(
      await deleteContact(ana.id),
      "form",
      "contacts.notFound",
    );
  });
});
