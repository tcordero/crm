import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteContactDialog } from "@/components/DeleteContactDialog";
import { formatDate, t } from "@/i18n";
import { getContact } from "@/services/contacts";

export const metadata: Metadata = {
  title: t("es", "contacts.detail.title"),
};

interface ContactDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ContactDetailPage({
  params,
}: ContactDetailPageProps) {
  const { id } = await params;
  const contact = await getContact(id);
  if (!contact) {
    notFound();
  }

  return (
    <section className="page page-narrow">
      <Link href="/contacts" className="back-link">
        {t("es", "contacts.detail.backToList")}
      </Link>

      <div className="page-header">
        <div>
          <p className="eyebrow">{t("es", "contacts.detail.title")}</p>
          <h1>{contact.name}</h1>
        </div>
        <div className="header-actions">
          <Link
            href={`/contacts/${contact.id}/edit`}
            className="button button-secondary"
          >
            {t("es", "common.actions.edit")}
          </Link>
          <DeleteContactDialog
            contactId={contact.id}
            contactName={contact.name}
          />
        </div>
      </div>

      <div className="card">
        <dl className="details-grid">
          <div>
            <dt>{t("es", "common.fields.email")}</dt>
            <dd>
              <a href={`mailto:${contact.email}`} className="text-link">
                {contact.email}
              </a>
            </dd>
          </div>
          <div>
            <dt>{t("es", "common.fields.phone")}</dt>
            <dd>
              {contact.phone ?? (
                <span className="muted">{t("es", "common.emptyValue")}</span>
              )}
            </dd>
          </div>
          <div>
            <dt>{t("es", "common.fields.jobTitle")}</dt>
            <dd>
              {contact.jobTitle ?? (
                <span className="muted">{t("es", "common.emptyValue")}</span>
              )}
            </dd>
          </div>
          <div>
            <dt>{t("es", "common.fields.company")}</dt>
            <dd>
              {contact.company ? (
                <Link
                  href={`/companies/${contact.company.id}`}
                  className="text-link"
                >
                  {contact.company.name}
                </Link>
              ) : (
                <span className="muted">
                  {t("es", "contacts.form.companyPlaceholder")}
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt>{t("es", "common.fields.createdAt")}</dt>
            <dd>{formatDate("es", contact.createdAt)}</dd>
          </div>
          <div>
            <dt>{t("es", "common.fields.updatedAt")}</dt>
            <dd>{formatDate("es", contact.updatedAt)}</dd>
          </div>
          <div className="details-full">
            <dt>{t("es", "common.fields.notes")}</dt>
            <dd className="pre-wrap">
              {contact.notes ?? (
                <span className="muted">
                  {t("es", "contacts.detail.notesEmpty")}
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
