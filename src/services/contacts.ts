import type { Company, Contact, Prisma } from "@prisma/client";
import {
  validateContactInput,
  type ContactInput,
} from "@/domain/contacts";
import type { DomainError } from "@/domain/errors";
import { activeKey } from "@/domain/keys";
import { prisma } from "@/lib/prisma";
import { sortCompaniesByName, sortContactsByName } from "./ordering";
import {
  PAGE_SIZE,
  normalizeQuery,
  parsePage,
} from "./companies";
import {
  prismaErrorCode,
  type ServiceResult,
} from "./shared";

export interface ContactRecord extends Contact {
  company: Company | null;
}

export interface ListContactsParams {
  q?: string | null;
  page?: number | string | null;
}

export interface ContactListResult {
  items: ContactRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: string;
}

export interface CompanyOption {
  id: string;
  name: string;
}

const NOT_FOUND_ERROR: DomainError = {
  field: "form",
  code: "contacts.notFound",
};

type ContactWithCompanyRow = Prisma.ContactGetPayload<{
  include: { company: true };
}>;

function presentContact(row: ContactWithCompanyRow): ContactRecord {
  return {
    ...row,
    company:
      row.company !== null && row.company.deletedAt === null
        ? row.company
        : null,
  };
}

function mapContactUniqueError(error: unknown): DomainError | null {
  if (prismaErrorCode(error) !== "P2002") {
    return null;
  }
  return { field: "email", code: "contacts.email.duplicate" };
}

function isRecordNotFound(error: unknown): boolean {
  return prismaErrorCode(error) === "P2025";
}

async function validateCompanyReference(
  companyId: string | null,
): Promise<DomainError | null> {
  if (companyId === null) {
    return null;
  }
  const company = await prisma.company.findFirst({
    where: { id: companyId, deletedAt: null },
    select: { id: true },
  });
  return company
    ? null
    : { field: "companyId", code: "contacts.company.notFound" };
}

async function emailIsDuplicate(
  emailKey: string,
  excludeId?: string,
): Promise<boolean> {
  const where: Prisma.ContactWhereInput = {
    deletedAt: null,
    activeEmailKey: emailKey,
  };
  if (excludeId !== undefined) {
    where.id = { not: excludeId };
  }
  const duplicate = await prisma.contact.findFirst({
    where,
    select: { id: true },
  });
  return duplicate !== null;
}

export async function listContacts(
  params: ListContactsParams = {},
): Promise<ContactListResult> {
  const query = normalizeQuery(params.q);
  const needle = query.toLowerCase();

  const rows = await prisma.contact.findMany({
    where: { deletedAt: null },
    include: { company: true },
  });
  const activeContacts = rows.map(presentContact);

  const filtered =
    needle === ""
      ? activeContacts
      : activeContacts.filter((contact) =>
          [
            contact.name,
            contact.email,
            contact.phone ?? "",
            contact.jobTitle ?? "",
            contact.company?.name ?? "",
          ].some((value) => value.toLowerCase().includes(needle)),
        );

  const sorted = sortContactsByName(filtered);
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

export async function getContact(id: string): Promise<ContactRecord | null> {
  if (id.trim() === "") {
    return null;
  }
  const row = await prisma.contact.findFirst({
    where: { id, deletedAt: null },
    include: { company: true },
  });
  return row === null ? null : presentContact(row);
}

export async function listCompanyOptions(): Promise<CompanyOption[]> {
  const companies = await prisma.company.findMany({
    where: { deletedAt: null },
    select: { id: true, name: true },
  });
  return sortCompaniesByName(companies);
}

export async function createContact(
  input: ContactInput,
): Promise<ServiceResult<ContactRecord>> {
  const validated = validateContactInput(input);
  if (!validated.ok) {
    return validated;
  }

  const values = validated.value;
  const emailKey = activeKey(values.email);

  const [companyError, duplicateEmail] = await Promise.all([
    validateCompanyReference(values.companyId),
    emailIsDuplicate(emailKey),
  ]);

  const errors: DomainError[] = [];
  if (duplicateEmail) {
    errors.push({ field: "email", code: "contacts.email.duplicate" });
  }
  if (companyError) {
    errors.push(companyError);
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  try {
    const contact = await prisma.contact.create({
      data: { ...values, activeEmailKey: emailKey },
      include: { company: true },
    });
    return { ok: true, data: presentContact(contact) };
  } catch (error) {
    const mapped = mapContactUniqueError(error);
    if (mapped) {
      return { ok: false, errors: [mapped] };
    }
    throw error;
  }
}

export async function updateContact(
  id: string,
  input: ContactInput,
): Promise<ServiceResult<ContactRecord>> {
  const existing = await prisma.contact.findFirst({
    where: { id, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    return { ok: false, errors: [NOT_FOUND_ERROR] };
  }

  const validated = validateContactInput(input);
  if (!validated.ok) {
    return validated;
  }

  const values = validated.value;
  const emailKey = activeKey(values.email);

  const [companyError, duplicateEmail] = await Promise.all([
    validateCompanyReference(values.companyId),
    emailIsDuplicate(emailKey, id),
  ]);

  const errors: DomainError[] = [];
  if (duplicateEmail) {
    errors.push({ field: "email", code: "contacts.email.duplicate" });
  }
  if (companyError) {
    errors.push(companyError);
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  try {
    const contact = await prisma.contact.update({
      where: { id },
      data: { ...values, activeEmailKey: emailKey },
      include: { company: true },
    });
    return { ok: true, data: presentContact(contact) };
  } catch (error) {
    if (isRecordNotFound(error)) {
      return { ok: false, errors: [NOT_FOUND_ERROR] };
    }
    const mapped = mapContactUniqueError(error);
    if (mapped) {
      return { ok: false, errors: [mapped] };
    }
    throw error;
  }
}

/**
 * Borrado lógico de un contacto: asigna `deletedAt` y libera su clave activa
 * para que el email pueda reutilizarse.
 */
export async function deleteContact(
  id: string,
): Promise<ServiceResult<ContactRecord>> {
  const existing = await prisma.contact.findFirst({
    where: { id, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    return { ok: false, errors: [NOT_FOUND_ERROR] };
  }

  try {
    const contact = await prisma.contact.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        activeEmailKey: null,
      },
      include: { company: true },
    });
    return { ok: true, data: presentContact(contact) };
  } catch (error) {
    if (isRecordNotFound(error)) {
      return { ok: false, errors: [NOT_FOUND_ERROR] };
    }
    throw error;
  }
}
