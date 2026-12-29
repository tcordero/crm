import type { DomainError, ValidationResult } from "./errors";
import {
  LIMITS,
  charLength,
  normalizeOptionalText,
  normalizeWhitespace,
} from "./text";

export interface ContactInput {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  notes?: string | null;
  companyId?: string | null;
}

export interface ContactValues {
  name: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  notes: string | null;
  companyId: string | null;
}

const EMAIL_PATTERN =
  /^[^\s@]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
const PHONE_ALLOWED_PATTERN = /^[0-9() -]+$/;

export function validateContactInput(
  input: ContactInput,
): ValidationResult<ContactValues> {
  const errors: DomainError[] = [];

  const name = normalizeWhitespace(input.name);
  if (name === "") {
    errors.push({ field: "name", code: "contacts.name.required" });
  } else if (charLength(name) > LIMITS.name) {
    errors.push({ field: "name", code: "contacts.name.tooLong" });
  }

  const email = (input.email ?? "").trim().toLowerCase();
  if (email === "") {
    errors.push({ field: "email", code: "contacts.email.required" });
  } else if (charLength(email) > LIMITS.email) {
    errors.push({ field: "email", code: "contacts.email.tooLong" });
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.push({ field: "email", code: "contacts.email.invalid" });
  }

  const phone = normalizeOptionalText(input.phone);
  if (phone !== null) {
    if (charLength(phone) > LIMITS.phone) {
      errors.push({ field: "phone", code: "contacts.phone.tooLong" });
    } else if (!PHONE_ALLOWED_PATTERN.test(phone)) {
      errors.push({ field: "phone", code: "contacts.phone.invalidChars" });
    } else {
      const digitCount = (phone.match(/\d/g) ?? []).length;
      if (
        digitCount < LIMITS.phoneDigitsMin ||
        digitCount > LIMITS.phoneDigitsMax
      ) {
        errors.push({ field: "phone", code: "contacts.phone.invalidDigits" });
      }
    }
  }

  const jobTitle = normalizeOptionalText(input.jobTitle);
  if (jobTitle !== null && charLength(jobTitle) > LIMITS.jobTitle) {
    errors.push({ field: "jobTitle", code: "contacts.jobTitle.tooLong" });
  }

  const notes = normalizeOptionalText(input.notes);
  if (notes !== null && charLength(notes) > LIMITS.notes) {
    errors.push({ field: "notes", code: "contacts.notes.tooLong" });
  }

  const companyId = normalizeOptionalText(input.companyId);

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      name,
      email,
      phone,
      jobTitle,
      notes,
      companyId,
    },
  };
}
