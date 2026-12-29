"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveContactAction } from "@/app/contacts/actions";
import { initialContactFormState } from "@/app/contacts/form-state";
import { t } from "@/i18n";
import type { CompanyOption } from "@/services/contacts";

interface ContactFormValues {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  notes: string | null;
  companyId: string | null;
}

interface ContactFormProps {
  mode: "create" | "edit";
  contact?: ContactFormValues;
  companies: CompanyOption[];
  presetCompanyId?: string | null;
}

export function ContactForm({
  mode,
  contact,
  companies,
  presetCompanyId,
}: ContactFormProps) {
  const [state, formAction, pending] = useActionState(
    saveContactAction,
    initialContactFormState,
  );
  const errors = state.errors;

  const cancelHref =
    mode === "edit" && contact ? `/contacts/${contact.id}` : "/contacts";
  const submitLabel =
    pending
      ? t("es", "common.actions.saving")
      : mode === "edit"
        ? t("es", "contacts.form.submitEdit")
        : t("es", "contacts.form.submitCreate");
  const selectedCompanyId =
    contact?.companyId ?? presetCompanyId ?? "";

  return (
    <form action={formAction} className="form" noValidate>
      {contact ? <input type="hidden" name="id" value={contact.id} /> : null}

      {errors.form ? (
        <p className="form-error" role="alert">
          {errors.form}
        </p>
      ) : null}

      <div className="field">
        <label htmlFor="contact-name">
          {t("es", "common.fields.name")}{" "}
          <span className="required-mark" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          defaultValue={contact?.name ?? ""}
          placeholder={t("es", "common.placeholders.contactName")}
          autoComplete="name"
          required
          aria-invalid={errors.name ? "true" : undefined}
          aria-describedby={errors.name ? "contact-name-error" : undefined}
        />
        {errors.name ? (
          <p id="contact-name-error" className="field-error" role="alert">
            {errors.name}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="contact-email">
          {t("es", "common.fields.email")}{" "}
          <span className="required-mark" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          defaultValue={contact?.email ?? ""}
          placeholder={t("es", "common.placeholders.contactEmail")}
          autoComplete="email"
          required
          aria-invalid={errors.email ? "true" : undefined}
          aria-describedby={errors.email ? "contact-email-error" : undefined}
        />
        {errors.email ? (
          <p id="contact-email-error" className="field-error" role="alert">
            {errors.email}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="contact-phone">{t("es", "common.fields.phone")}</label>
        <input
          id="contact-phone"
          name="phone"
          type="tel"
          defaultValue={contact?.phone ?? ""}
          placeholder={t("es", "common.placeholders.contactPhone")}
          autoComplete="tel"
          aria-invalid={errors.phone ? "true" : undefined}
          aria-describedby={errors.phone ? "contact-phone-error" : undefined}
        />
        {errors.phone ? (
          <p id="contact-phone-error" className="field-error" role="alert">
            {errors.phone}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="contact-job-title">
          {t("es", "common.fields.jobTitle")}
        </label>
        <input
          id="contact-job-title"
          name="jobTitle"
          type="text"
          defaultValue={contact?.jobTitle ?? ""}
          placeholder={t("es", "common.placeholders.contactJobTitle")}
          autoComplete="organization-title"
          aria-invalid={errors.jobTitle ? "true" : undefined}
          aria-describedby={
            errors.jobTitle ? "contact-job-title-error" : undefined
          }
        />
        {errors.jobTitle ? (
          <p id="contact-job-title-error" className="field-error" role="alert">
            {errors.jobTitle}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="contact-company">
          {t("es", "common.fields.company")}
        </label>
        <select
          id="contact-company"
          name="companyId"
          defaultValue={selectedCompanyId}
          aria-invalid={errors.companyId ? "true" : undefined}
          aria-describedby={
            errors.companyId ? "contact-company-error" : undefined
          }
        >
          <option value="">{t("es", "contacts.form.companyPlaceholder")}</option>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </select>
        {errors.companyId ? (
          <p id="contact-company-error" className="field-error" role="alert">
            {errors.companyId}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="contact-notes">{t("es", "common.fields.notes")}</label>
        <textarea
          id="contact-notes"
          name="notes"
          rows={6}
          defaultValue={contact?.notes ?? ""}
          placeholder={t("es", "common.placeholders.contactNotes")}
          aria-invalid={errors.notes ? "true" : undefined}
          aria-describedby={errors.notes ? "contact-notes-error" : undefined}
        />
        {errors.notes ? (
          <p id="contact-notes-error" className="field-error" role="alert">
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
