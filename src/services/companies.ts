import type { Company, Prisma } from "@prisma/client";
import {
  validateCompanyInput,
  type CompanyInput,
} from "@/domain/companies";
import type { DomainError } from "@/domain/errors";
import { activeKey } from "@/domain/keys";
import { prisma } from "@/lib/prisma";
import { sortCompaniesByName, sortContactsByName } from "./ordering";
import {
  prismaErrorCode,
  prismaUniqueTarget,
  type ServiceResult,
} from "./shared";

export const PAGE_SIZE = 20;

export interface ListCompaniesParams {
  q?: string | null;
  page?: number | string | null;
}

export interface CompanyListResult {
  items: Company[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: string;
}

const NOT_FOUND_ERROR: DomainError = {
  field: "form",
  code: "companies.notFound",
};

export function normalizeQuery(q: string | null | undefined): string {
  return (q ?? "").trim();
}

export function parsePage(page: number | string | null | undefined): number {
  if (typeof page === "number") {
    return Number.isInteger(page) && page >= 1 ? page : 1;
  }
  const raw = (page ?? "").trim();
  if (!/^\d+$/.test(raw)) {
    return 1;
  }
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : 1;
}

function mapCompanyUniqueError(error: unknown): DomainError | null {
  if (prismaErrorCode(error) !== "P2002") {
    return null;
  }
  const target = prismaUniqueTarget(error).toLowerCase();
  if (target.includes("domain")) {
    return { field: "domain", code: "companies.domain.duplicate" };
  }
  return { field: "name", code: "companies.name.duplicate" };
}

function isRecordNotFound(error: unknown): boolean {
  return prismaErrorCode(error) === "P2025";
}

async function findActiveDuplicates(
  nameKey: string,
  domainKey: string | null,
  excludeId?: string,
): Promise<DomainError[]> {
  const or: Prisma.CompanyWhereInput[] = [{ activeNameKey: nameKey }];
  if (domainKey !== null) {
    or.push({ activeDomainKey: domainKey });
  }

  const where: Prisma.CompanyWhereInput = {
    deletedAt: null,
    OR: or,
  };
  if (excludeId !== undefined) {
    where.id = { not: excludeId };
  }

  const rows = await prisma.company.findMany({
    where,
    select: { activeNameKey: true, activeDomainKey: true },
  });

  const errors: DomainError[] = [];
  if (rows.some((row) => row.activeNameKey === nameKey)) {
    errors.push({ field: "name", code: "companies.name.duplicate" });
  }
  if (
    domainKey !== null &&
    rows.some((row) => row.activeDomainKey === domainKey)
  ) {
    errors.push({ field: "domain", code: "companies.domain.duplicate" });
  }
  return errors;
}

export async function listCompanies(
  params: ListCompaniesParams = {},
): Promise<CompanyListResult> {
  const query = normalizeQuery(params.q);
  const needle = query.toLowerCase();

  const rows = await prisma.company.findMany({
    where: { deletedAt: null },
  });

  const filtered =
    needle === ""
      ? rows
      : rows.filter(
          (company) =>
            company.name.toLowerCase().includes(needle) ||
            (company.domain !== null &&
              company.domain.toLowerCase().includes(needle)),
        );

  const sorted = sortCompaniesByName(filtered);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(parsePage(params.page), totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;

  return {
    items: sorted.slice(start, start + PAGE_SIZE),
    total,
    page: currentPage,
    pageSize: PAGE_SIZE,
    totalPages,
    query,
  };
}

export async function getCompany(id: string): Promise<Company | null> {
  if (id.trim() === "") {
    return null;
  }
  return prisma.company.findFirst({
    where: { id, deletedAt: null },
  });
}

export async function listActiveContactsByCompany(companyId: string) {
  const contacts = await prisma.contact.findMany({
    where: { companyId, deletedAt: null },
  });
  return sortContactsByName(contacts);
}

export async function countActiveContactsByCompany(
  companyId: string,
): Promise<number> {
  return prisma.contact.count({
    where: { companyId, deletedAt: null },
  });
}

export async function createCompany(
  input: CompanyInput,
): Promise<ServiceResult<Company>> {
  const validated = validateCompanyInput(input);
  if (!validated.ok) {
    return validated;
  }

  const { name, domain, notes } = validated.value;
  const nameKey = activeKey(name);
  const domainKey = domain === null ? null : activeKey(domain);

  const duplicateErrors = await findActiveDuplicates(nameKey, domainKey);
  if (duplicateErrors.length > 0) {
    return { ok: false, errors: duplicateErrors };
  }

  try {
    const company = await prisma.company.create({
      data: {
        name,
        domain,
        notes,
        activeNameKey: nameKey,
        activeDomainKey: domainKey,
      },
    });
    return { ok: true, data: company };
  } catch (error) {
    const mapped = mapCompanyUniqueError(error);
    if (mapped) {
      return { ok: false, errors: [mapped] };
    }
    throw error;
  }
}

export async function updateCompany(
  id: string,
  input: CompanyInput,
): Promise<ServiceResult<Company>> {
  const existing = await prisma.company.findFirst({
    where: { id, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    return { ok: false, errors: [NOT_FOUND_ERROR] };
  }

  const validated = validateCompanyInput(input);
  if (!validated.ok) {
    return validated;
  }

  const { name, domain, notes } = validated.value;
  const nameKey = activeKey(name);
  const domainKey = domain === null ? null : activeKey(domain);

  const duplicateErrors = await findActiveDuplicates(nameKey, domainKey, id);
  if (duplicateErrors.length > 0) {
    return { ok: false, errors: duplicateErrors };
  }

  try {
    const company = await prisma.company.update({
      where: { id },
      data: {
        name,
        domain,
        notes,
        activeNameKey: nameKey,
        activeDomainKey: domainKey,
      },
    });
    return { ok: true, data: company };
  } catch (error) {
    if (isRecordNotFound(error)) {
      return { ok: false, errors: [NOT_FOUND_ERROR] };
    }
    const mapped = mapCompanyUniqueError(error);
    if (mapped) {
      return { ok: false, errors: [mapped] };
    }
    throw error;
  }
}

/**
 * Borrado lógico de una empresa. En la misma transacción desasocia todos los
 * contactos que la referencian (activos y eliminados lógicamente) y libera
 * las claves activas de nombre y dominio.
 */
export async function deleteCompany(
  id: string,
): Promise<ServiceResult<Company>> {
  const now = new Date();

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.company.findFirst({
        where: { id, deletedAt: null },
        select: { id: true },
      });
      if (!existing) {
        return { ok: false, errors: [NOT_FOUND_ERROR] };
      }

      await tx.contact.updateMany({
        where: { companyId: id },
        data: { companyId: null, updatedAt: now },
      });

      const company = await tx.company.update({
        where: { id },
        data: {
          deletedAt: now,
          activeNameKey: null,
          activeDomainKey: null,
        },
      });

      return { ok: true, data: company };
    });
  } catch (error) {
    if (isRecordNotFound(error)) {
      return { ok: false, errors: [NOT_FOUND_ERROR] };
    }
    throw error;
  }
}
