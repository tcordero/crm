"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import type { DomainError, ErrorField } from "@/domain/errors";
import { errorMessage, t } from "@/i18n";
import {
  createContact,
  deleteContact,
  updateContact,
  type ContactRecord,
} from "@/services/contacts";
import type { ServiceResult } from "@/services/shared";
import type { ContactFormField, ContactFormState } from "./form-state";

function readFormText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function mapField(field: ErrorField): ContactFormField | null {
  switch (field) {
    case "name":
    case "email":
    case "phone":
    case "jobTitle":
    case "companyId":
    case "notes":
    case "form":
      return field;
    default:
      return null;
  }
}

function toFormErrors(errors: DomainError[]): ContactFormState["errors"] {
  const result: ContactFormState["errors"] = {};
  for (const error of errors) {
    const field = mapField(error.field) ?? "form";
    if (result[field] === undefined) {
      result[field] = errorMessage("es", error.code, error.params);
    }
  }
  return result;
}

const UNEXPECTED_ERROR: ContactFormState = {
  errors: { form: t("es", "common.unexpectedError") },
};

export async function saveContactAction(
  _previousState: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const id = readFormText(formData, "id").trim();
  const input = {
    name: readFormText(formData, "name"),
    email: readFormText(formData, "email"),
    phone: readFormText(formData, "phone"),
    jobTitle: readFormText(formData, "jobTitle"),
    companyId: readFormText(formData, "companyId"),
    notes: readFormText(formData, "notes"),
  };

  let result: ServiceResult<ContactRecord>;
  try {
    result =
      id === ""
        ? await createContact(input)
        : await updateContact(id, input);
  } catch (error) {
    console.error(error);
    return UNEXPECTED_ERROR;
  }

  if (!result.ok) {
    if (result.errors.some((error) => error.code === "contacts.notFound")) {
      notFound();
    }
    return { errors: toFormErrors(result.errors) };
  }

  revalidatePath("/contacts");
  revalidatePath("/companies");
  redirect(`/contacts/${result.data.id}`);
}

export async function deleteContactAction(formData: FormData): Promise<void> {
  const id = readFormText(formData, "id").trim();
  if (id === "") {
    notFound();
  }

  let result: ServiceResult<ContactRecord>;
  try {
    result = await deleteContact(id);
  } catch (error) {
    console.error(error);
    throw error;
  }

  if (!result.ok) {
    notFound();
  }

  revalidatePath("/contacts");
  revalidatePath("/companies");
  redirect("/contacts");
}
