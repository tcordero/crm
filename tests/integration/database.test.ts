import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { cleanDatabase } from "./helpers";

beforeEach(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
  await prisma.$disconnect();
});

describe("base de datos — restricciones únicas de claves activas", () => {
  it("CA-04: rechaza en base de datos dos empresas activas con la misma clave de nombre o dominio", async () => {
    await prisma.company.create({
      data: {
        name: "Empresa A",
        activeNameKey: "clave-nombre-compartida",
        activeDomainKey: "clave-dominio-a",
      },
    });

    await expect(
      prisma.company.create({
        data: {
          name: "Empresa B",
          activeNameKey: "clave-nombre-compartida",
          activeDomainKey: "clave-dominio-b",
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });

    await expect(
      prisma.company.create({
        data: {
          name: "Empresa C",
          activeNameKey: "clave-nombre-c",
          activeDomainKey: "clave-dominio-a",
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });
  });

  it("CA-04: permite varias empresas eliminadas lógicamente con claves activas nulas", async () => {
    const now = new Date();
    await prisma.company.create({
      data: {
        name: "Empresa eliminada 1",
        activeNameKey: null,
        activeDomainKey: null,
        deletedAt: now,
      },
    });
    await prisma.company.create({
      data: {
        name: "Empresa eliminada 2",
        activeNameKey: null,
        activeDomainKey: null,
        deletedAt: now,
      },
    });

    expect(await prisma.company.count()).toBe(2);
  });

  it("CA-04: rechaza en base de datos dos contactos activos con la misma clave de email y permite eliminados", async () => {
    await prisma.contact.create({
      data: {
        name: "Contacto A",
        email: "a@ejemplo.com",
        activeEmailKey: "clave-email-compartida",
      },
    });

    await expect(
      prisma.contact.create({
        data: {
          name: "Contacto B",
          email: "b@ejemplo.com",
          activeEmailKey: "clave-email-compartida",
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });

    const now = new Date();
    await prisma.contact.create({
      data: {
        name: "Contacto eliminado 1",
        email: "eliminado1@ejemplo.com",
        activeEmailKey: null,
        deletedAt: now,
      },
    });
    await prisma.contact.create({
      data: {
        name: "Contacto eliminado 2",
        email: "eliminado2@ejemplo.com",
        activeEmailKey: null,
        deletedAt: now,
      },
    });

    expect(await prisma.contact.count()).toBe(3);
  });
});
