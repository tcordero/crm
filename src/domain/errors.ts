export const COMPANY_ERROR_CODES = [
  "companies.name.required",
  "companies.name.tooLong",
  "companies.name.duplicate",
  "companies.domain.invalid",
  "companies.domain.duplicate",
  "companies.notes.tooLong",
  "companies.notFound",
] as const;

export const CONTACT_ERROR_CODES = [
  "contacts.name.required",
  "contacts.name.tooLong",
  "contacts.email.required",
  "contacts.email.tooLong",
  "contacts.email.invalid",
  "contacts.email.duplicate",
  "contacts.phone.tooLong",
  "contacts.phone.invalidChars",
  "contacts.phone.invalidDigits",
  "contacts.jobTitle.tooLong",
  "contacts.notes.tooLong",
  "contacts.company.notFound",
  "contacts.notFound",
] as const;

export const ALL_ERROR_CODES = [
  ...COMPANY_ERROR_CODES,
  ...CONTACT_ERROR_CODES,
] as const;

export type ErrorCode = (typeof ALL_ERROR_CODES)[number];

export type ErrorField =
  | "name"
  | "domain"
  | "notes"
  | "email"
  | "phone"
  | "jobTitle"
  | "companyId"
  | "form";

export interface DomainError {
  field: ErrorField;
  code: ErrorCode;
  params?: Record<string, string | number>;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: DomainError[] };
