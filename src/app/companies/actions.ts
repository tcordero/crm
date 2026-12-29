"use server";

import type { Company } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import type { DomainError, ErrorField } from "@/domain/errors";
import { errorMessage, t } from "@/i18n";
import {
  createCompany,
  deleteCompany,
  updateCompany,
} from "@/services/companies";
import type { ServiceResult } from "@/services/shared";
import type { CompanyFormField, CompanyFormState } from "./form-state";

function readFormText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function mapField(field: ErrorField): CompanyFormField | null {
  switch (field) {
    case "name":
    case "domain":
    case "notes":
    case "form":
      return field;
    default:
      return null;
  }
}

function toFormErrors(errors: DomainError[]): CompanyFormState["errors"] {
  const result: CompanyFormState["errors"] = {};
  for (const error of errors) {
    const field = mapField(error.field) ?? "form";
    if (result[field] === undefined) {
      result[field] = errorMessage("es", error.code, error.params);
    }
  }
  return result;
}

const UNEXPECTED_ERROR: CompanyFormState = {
  errors: { form: t("es", "common.unexpectedError") },
};

export async function saveCompanyAction(
  _previousState: CompanyFormState,
  formData: FormData,
): Promise<CompanyFormState> {
  const id = readFormText(formData, "id").trim();
  const input = {
    name: readFormText(formData, "name"),
    domain: readFormText(formData, "domain"),
    notes: readFormText(formData, "notes"),
  };

  let result: ServiceResult<Company>;
  try {
    result =
      id === ""
        ? await createCompany(input)
        : await updateCompany(id, input);
  } catch (error) {
    console.error(error);
    return UNEXPECTED_ERROR;
  }

  if (!result.ok) {
    if (result.errors.some((error) => error.code === "companies.notFound")) {
      notFound();
    }
    return { errors: toFormErrors(result.errors) };
  }

  revalidatePath("/companies");
  revalidatePath("/contacts");
  redirect(`/companies/${result.data.id}`);
}

export async function deleteCompanyAction(formData: FormData): Promise<void> {
  const id = readFormText(formData, "id").trim();
  if (id === "") {
    notFound();
  }

  let result: ServiceResult<Company>;
  try {
    result = await deleteCompany(id);
  } catch (error) {
    console.error(error);
    throw error;
  }

  if (!result.ok) {
    notFound();
  }

  revalidatePath("/companies");
  revalidatePath("/contacts");
  redirect("/companies");
}
