"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveCompanyAction } from "@/app/companies/actions";
import { initialCompanyFormState } from "@/app/companies/form-state";
import { t } from "@/i18n";

interface CompanyFormValues {
  id: string;
  name: string;
  domain: string | null;
  notes: string | null;
}

interface CompanyFormProps {
  mode: "create" | "edit";
  company?: CompanyFormValues;
}

export function CompanyForm({ mode, company }: CompanyFormProps) {
  const [state, formAction, pending] = useActionState(
    saveCompanyAction,
    initialCompanyFormState,
  );
  const errors = state.errors;

  const cancelHref =
    mode === "edit" && company ? `/companies/${company.id}` : "/companies";
  const submitLabel =
    pending
      ? t("es", "common.actions.saving")
      : mode === "edit"
        ? t("es", "companies.form.submitEdit")
        : t("es", "companies.form.submitCreate");

  return (
    <form action={formAction} className="form" noValidate>
      {company ? <input type="hidden" name="id" value={company.id} /> : null}

      {errors.form ? (
        <p className="form-error" role="alert">
          {errors.form}
        </p>
      ) : null}

      <div className="field">
        <label htmlFor="company-name">
          {t("es", "common.fields.name")}{" "}
          <span className="required-mark" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id="company-name"
          name="name"
          type="text"
          defaultValue={company?.name ?? ""}
          placeholder={t("es", "common.placeholders.companyName")}
          autoComplete="organization"
          required
          aria-invalid={errors.name ? "true" : undefined}
          aria-describedby={errors.name ? "company-name-error" : undefined}
        />
        {errors.name ? (
          <p id="company-name-error" className="field-error" role="alert">
            {errors.name}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="company-domain">{t("es", "common.fields.domain")}</label>
        <input
          id="company-domain"
          name="domain"
          type="text"
          inputMode="url"
          defaultValue={company?.domain ?? ""}
          placeholder={t("es", "common.placeholders.companyDomain")}
          autoComplete="url"
          aria-invalid={errors.domain ? "true" : undefined}
          aria-describedby={errors.domain ? "company-domain-error" : undefined}
        />
        {errors.domain ? (
          <p id="company-domain-error" className="field-error" role="alert">
            {errors.domain}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="company-notes">{t("es", "common.fields.notes")}</label>
        <textarea
          id="company-notes"
          name="notes"
          rows={6}
          defaultValue={company?.notes ?? ""}
          placeholder={t("es", "common.placeholders.companyNotes")}
          aria-invalid={errors.notes ? "true" : undefined}
          aria-describedby={errors.notes ? "company-notes-error" : undefined}
        />
        {errors.notes ? (
          <p id="company-notes-error" className="field-error" role="alert">
            {errors.notes}
          </p>
        ) : null}
      </div>

      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={pending}>
          {submitLabel}
        </button>
        <Link href={cancelHref} className="button button-secondary">
          {t("es", "common.actions.cancel")}
        </Link>
      </div>
    </form>
  );
}
