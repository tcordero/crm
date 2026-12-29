import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  countActiveContactsByCompany,
  createCompany,
  deleteCompany,
  getCompany,
  listActiveContactsByCompany,
  listCompanies,
  updateCompany,
} from "@/services/companies";
import {
  createContact,
  deleteContact,
  getContact,
  listCompanyOptions,
} from "@/services/contacts";
import { cleanDatabase, errorCodes, expectFieldError } from "./helpers";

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

describe("empresas — alta, validaciones y unicidad", () => {
  it("CA-01: crea una empresa normalizando dominio y asigna timestamps", async () => {
    const result = await createCompany({
      name: "Acme",
      domain: "https://www.Acme.com/",
      notes: "Cliente clave",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data).toMatchObject({
      name: "Acme",
      domain: "acme.com",
      notes: "Cliente clave",
      deletedAt: null,
    });
    expect(result.data.createdAt).toBeInstanceOf(Date);
    expect(result.data.updatedAt).toBeInstanceOf(Date);

    const list = await listCompanies();
    expect(list.total).toBe(1);
    expect(list.items.map((company) => company.id)).toEqual([result.data.id]);

    const detail = await getCompany(result.data.id);
    expect(detail).toMatchObject({
      id: result.data.id,
      name: "Acme",
      domain: "acme.com",
      notes: "Cliente clave",
      deletedAt: null,
    });
  });

  it("CA-02: rechaza nombre vacío o demasiado largo sin persistir", async () => {
    const empty = await createCompany({ name: "   " });
    expectFieldError(empty, "name", "companies.name.required");

    const long = await createCompany({ name: "a".repeat(101) });
    expectFieldError(long, "name", "companies.name.tooLong");

    expect(await prisma.company.count()).toBe(0);
  });

  it("CA-03: aplica unicidad de nombre solo entre empresas activas", async () => {
    const first = await mustCreateCompany({ name: "Acme" });

    const realDuplicate = await createCompany({ name: "  ACME " });
    expectFieldError(realDuplicate, "name", "companies.name.duplicate");

    const deleted = await deleteCompany(first.id);
    expect(deleted.ok).toBe(true);

    const recreated = await createCompany({ name: "Acme" });
    expect(recreated.ok).toBe(true);
    expect(await prisma.company.count({ where: { deletedAt: null } })).toBe(1);
  });

  it("CA-03: dos empresas activas no pueden compartir nombre con distinto casing/espacios", async () => {
    await mustCreateCompany({ name: "Acme Corp" });
    const duplicate = await createCompany({ name: "  ACME   CORP " });
    expectFieldError(duplicate, "name", "companies.name.duplicate");
  });

  it("CA-04: normaliza dominios y rechaza dominios inválidos", async () => {
    const normalized = await mustCreateCompany({
      name: "Ejemplo",
      domain: "https://www.Ejemplo.com/ruta?x=1",
    });
    expect(normalized.domain).toBe("ejemplo.com");

    const invalid = await createCompany({
      name: "Otro",
      domain: "no es dominio",
    });
    expectFieldError(invalid, "domain", "companies.domain.invalid");

    const blank = await mustCreateCompany({ name: "Sin dominio", domain: "   " });
    expect(blank.domain).toBeNull();

    expect(await prisma.company.count()).toBe(2);
  });

  it("CA-05: aplica unicidad de dominio solo entre empresas activas y permite varios null", async () => {
    const first = await mustCreateCompany({
      name: "Ejemplo",
      domain: "https://www.Ejemplo.com/",
    });
    await mustCreateCompany({ name: "Sin dominio A", domain: "" });
    await mustCreateCompany({ name: "Sin dominio B", domain: null });

    const duplicate = await createCompany({
      name: "Otra",
      domain: "ejemplo.com",
    });
    expectFieldError(duplicate, "domain", "companies.domain.duplicate");

    await deleteCompany(first.id);
    const reused = await createCompany({
      name: "Ejemplo Nuevo",
      domain: "ejemplo.com",
    });
    expect(reused.ok).toBe(true);
  });

  it("CA-02/CA-04: rechaza notas de más de 2000 caracteres y valida todos los campos", async () => {
    const result = await createCompany({
      name: "",
      domain: "no es dominio",
      notes: "n".repeat(2001),
    });
    expect(errorCodes(result)).toEqual([
      "companies.domain.invalid",
      "companies.name.required",
      "companies.notes.tooLong",
    ]);
    expect(await prisma.company.count()).toBe(0);
  });
});

describe("empresas — edición", () => {
  it("CA-06: edita nombre, dominio y notas, actualiza updatedAt y libera las claves anteriores", async () => {
    const created = await mustCreateCompany({
      name: "Acme",
      domain: "acme.com",
      notes: "Inicial",
    });

    await new Promise((resolve) => setTimeout(resolve, 15));

    const updated = await updateCompany(created.id, {
      name: "  Beta   Corp ",
      domain: "https://www.Beta.org/",
      notes: "Actualizado",
    });

    expect(updated.ok).toBe(true);
    if (!updated.ok) return;
    expect(updated.data).toMatchObject({
      id: created.id,
      name: "Beta Corp",
      domain: "beta.org",
      notes: "Actualizado",
    });
    expect(updated.data.updatedAt.getTime()).toBeGreaterThan(
      created.updatedAt.getTime(),
    );

    // Las claves anteriores quedan libres para otra empresa activa.
    const reuseOld = await createCompany({ name: "Acme", domain: "acme.com" });
    expect(reuseOld.ok).toBe(true);

    // Conservar el propio nombre y dominio al editar no es duplicado.
    const keepOwn = await updateCompany(created.id, {
      name: "Beta Corp",
      domain: "beta.org",
      notes: null,
    });
    expect(keepOwn.ok).toBe(true);
  });

  it("aplica las mismas validaciones que el alta y detecta duplicados de otras empresas", async () => {
    const acme = await mustCreateCompany({ name: "Acme", domain: "acme.com" });
    const beta = await mustCreateCompany({ name: "Beta", domain: "beta.org" });

    expectFieldError(
      await updateCompany(acme.id, { name: "" }),
      "name",
      "companies.name.required",
    );
    expectFieldError(
      await updateCompany(acme.id, { name: "Acme", domain: "no es dominio" }),
      "domain",
      "companies.domain.invalid",
    );
    expectFieldError(
      await updateCompany(acme.id, { name: "Beta" }),
      "name",
      "companies.name.duplicate",
    );
    expectFieldError(
      await updateCompany(acme.id, { name: "Acme", domain: "BETA.org" }),
      "domain",
      "companies.domain.duplicate",
    );

    const untouched = await getCompany(acme.id);
    expect(untouched).toMatchObject({ name: "Acme", domain: "acme.com" });

    expectFieldError(
      await updateCompany("inexistente", { name: "Acme" }),
      "form",
      "companies.notFound",
    );

    await deleteCompany(beta.id);
    expectFieldError(
      await updateCompany(beta.id, { name: "Beta" }),
      "form",
      "companies.notFound",
    );
  });
});

describe("empresas — borrado lógico y contactos", () => {
  it("CA-07: elimina lógicamente, desasocia contactos activos y eliminados, y devuelve 404 lógico al volver a operar", async () => {
    const company = await mustCreateCompany({
      name: "Acme",
      domain: "acme.com",
    });
    const ana = await mustCreateContact({
      name: "Ana",
      email: "ana@ejemplo.com",
      companyId: company.id,
    });
    const luis = await mustCreateContact({
      name: "Luis",
      email: "luis@ejemplo.com",
      companyId: company.id,
    });
    const borrado = await mustCreateContact({
      name: "Borrado",
      email: "borrado@ejemplo.com",
      companyId: company.id,
    });
    const deletedContact = await deleteContact(borrado.id);
    expect(deletedContact.ok).toBe(true);

    expect(await countActiveContactsByCompany(company.id)).toBe(2);

    const result = await deleteCompany(company.id);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.deletedAt).toBeInstanceOf(Date);
    expect(result.data.activeNameKey).toBeNull();
    expect(result.data.activeDomainKey).toBeNull();

    // Misma fila en base de datos, pero invisible para la aplicación.
    const raw = await prisma.company.findUnique({ where: { id: company.id } });
    expect(raw?.deletedAt).toBeInstanceOf(Date);

    expect(await getCompany(company.id)).toBeNull();
    expect(await listActiveContactsByCompany(company.id)).toEqual([]);
    expect(await countActiveContactsByCompany(company.id)).toBe(0);
    expect((await listCompanies()).total).toBe(0);
    expect(await listCompanyOptions()).toEqual([]);

    const anaAfter = await getContact(ana.id);
    const luisAfter = await getContact(luis.id);
    const borradoAfter = await prisma.contact.findUnique({
      where: { id: borrado.id },
    });
    expect(anaAfter).toMatchObject({ deletedAt: null, companyId: null, company: null });
    expect(luisAfter).toMatchObject({ deletedAt: null, companyId: null, company: null });
    expect(borradoAfter?.deletedAt).toBeInstanceOf(Date);
    expect(borradoAfter?.companyId).toBeNull();

    // El nombre y dominio quedan disponibles para una empresa nueva.
    const recreated = await createCompany({ name: "Acme", domain: "acme.com" });
    expect(recreated.ok).toBe(true);

    expectFieldError(
      await deleteCompany(company.id),
      "form",
      "companies.notFound",
    );
    expectFieldError(
      await updateCompany(company.id, { name: "Acme" }),
      "form",
      "companies.notFound",
    );
  });

  it("CA-09: el detalle de empresa lista solo contactos activos en orden alfabético", async () => {
    const company = await mustCreateCompany({ name: "Acme" });
    const zoe = await mustCreateContact({
      name: "Zoe",
      email: "zoe@ejemplo.com",
      companyId: company.id,
    });
    const ana = await mustCreateContact({
      name: "Ana",
      email: "ana@ejemplo.com",
      companyId: company.id,
    });
    const borrado = await mustCreateContact({
      name: "Borrado",
      email: "borrado@ejemplo.com",
      companyId: company.id,
    });
    await deleteContact(borrado.id);

    const contacts = await listActiveContactsByCompany(company.id);
    expect(contacts.map((contact) => contact.id)).toEqual([ana.id, zoe.id]);
  });
});

describe("empresas — listado, orden, búsqueda y paginación", () => {
  it("CA-08: pagina de 20 en 20, ordena por nombre con locale es y clampea la página fuera de rango", async () => {
    for (let index = 25; index >= 1; index -= 1) {
      await mustCreateCompany({
        name: `Empresa ${String(index).padStart(2, "0")}`,
      });
    }

    const page1 = await listCompanies();
    expect(page1.total).toBe(25);
    expect(page1.page).toBe(1);
    expect(page1.totalPages).toBe(2);
    expect(page1.pageSize).toBe(20);
    expect(page1.items).toHaveLength(20);
    expect(page1.items[0].name).toBe("Empresa 01");
    expect(page1.items[19].name).toBe("Empresa 20");

    const page2 = await listCompanies({ page: 2 });
    expect(page2.page).toBe(2);
    expect(page2.items).toHaveLength(5);
    expect(page2.items[0].name).toBe("Empresa 21");
    expect(page2.items[4].name).toBe("Empresa 25");

    const outOfRange = await listCompanies({ page: 99 });
    expect(outOfRange.page).toBe(2);
    expect(outOfRange.items).toHaveLength(5);
    expect(outOfRange.items[0].name).toBe("Empresa 21");

    const invalidPage = await listCompanies({ page: "abc" });
    expect(invalidPage.page).toBe(1);
  });

  it("CA-08: ordena con locale es (acentos antes que letras posteriores) y excluye eliminadas", async () => {
    await mustCreateCompany({ name: "Zeta" });
    await mustCreateCompany({ name: "Ábaco" });
    await mustCreateCompany({ name: "Beta" });
    const deleted = await mustCreateCompany({ name: "Alfa" });
    await deleteCompany(deleted.id);

    const result = await listCompanies();
    expect(result.items.map((company) => company.name)).toEqual([
      "Ábaco",
      "Beta",
      "Zeta",
    ]);
    expect(result.total).toBe(3);
  });

  it("CA-08: busca por substring case-insensitive sin ignorar acentos, en nombre o dominio", async () => {
    const acme = await mustCreateCompany({ name: "Acme", domain: "acme.com" });
    await mustCreateCompany({ name: "Ácme", domain: null });
    await mustCreateCompany({ name: "Globex", domain: "globex.io" });
    const borrada = await mustCreateCompany({
      name: "Acme Borrada",
      domain: "acme-borrada.com",
    });
    await deleteCompany(borrada.id);

    const lower = await listCompanies({ q: "acm" });
    expect(lower.items.map((company) => company.id)).toEqual([acme.id]);

    const upperTrimmed = await listCompanies({ q: "  ACME  " });
    expect(upperTrimmed.items.map((company) => company.id)).toEqual([acme.id]);
    expect(upperTrimmed.query).toBe("ACME");

    const withoutAccent = await listCompanies({ q: "acme" });
    expect(withoutAccent.items.map((company) => company.name)).toEqual(["Acme"]);

    const byDomain = await listCompanies({ q: "GLOB" });
    expect(byDomain.items.map((company) => company.name)).toEqual(["Globex"]);

    const withAccent = await listCompanies({ q: "Ácme" });
    expect(withAccent.items.map((company) => company.name)).toEqual(["Ácme"]);

    const none = await listCompanies({ q: "zzz" });
    expect(none.total).toBe(0);
    expect(none.items).toEqual([]);
    expect(none.page).toBe(1);
  });

  it("CA-08: una búsqueda vacía devuelve todas las activas", async () => {
    await mustCreateCompany({ name: "Acme" });
    await mustCreateCompany({ name: "Beta" });

    const result = await listCompanies({ q: "   " });
    expect(result.total).toBe(2);
    expect(result.query).toBe("");
  });
});
