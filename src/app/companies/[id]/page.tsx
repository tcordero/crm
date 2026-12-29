import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteCompanyDialog } from "@/components/DeleteCompanyDialog";
import { formatDate, t } from "@/i18n";
import {
  getCompany,
  listActiveContactsByCompany,
} from "@/services/companies";

export const metadata: Metadata = {
  title: t("es", "companies.detail.title"),
};

interface CompanyDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function CompanyDetailPage({
  params,
}: CompanyDetailPageProps) {
  const { id } = await params;
  const company = await getCompany(id);
  if (!company) {
    notFound();
  }

  const contacts = await listActiveContactsByCompany(company.id);

  return (
    <section className="page page-narrow">
      <Link href="/companies" className="back-link">
        {t("es", "companies.detail.backToList")}
      </Link>

      <div className="page-header">
        <div>
          <p className="eyebrow">{t("es", "companies.detail.title")}</p>
          <h1>{company.name}</h1>
        </div>
        <div className="header-actions">
          <Link
            href={`/companies/${company.id}/edit`}
            className="button button-secondary"
          >
            {t("es", "common.actions.edit")}
          </Link>
          <DeleteCompanyDialog
            companyId={company.id}
            companyName={company.name}
            activeContactsCount={contacts.length}
          />
        </div>
      </div>

      <div className="card">
        <dl className="details-grid">
          <div>
            <dt>{t("es", "common.fields.domain")}</dt>
            <dd>
              {company.domain ?? (
                <span className="muted">{t("es", "common.emptyValue")}</span>
              )}
            </dd>
          </div>
          <div>
            <dt>{t("es", "common.fields.createdAt")}</dt>
            <dd>{formatDate("es", company.createdAt)}</dd>
          </div>
          <div>
            <dt>{t("es", "common.fields.updatedAt")}</dt>
            <dd>{formatDate("es", company.updatedAt)}</dd>
          </div>
          <div className="details-full">
            <dt>{t("es", "common.fields.notes")}</dt>
            <dd className="pre-wrap">
              {company.notes ?? (
                <span className="muted">
                  {t("es", "companies.detail.notesEmpty")}
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="section-header">
        <h2>{t("es", "companies.detail.contactsTitle")}</h2>
        <Link
          href={`/contacts/new?companyId=${company.id}`}
          className="button button-primary button-small"
        >
          {t("es", "companies.detail.addContact")}
        </Link>
      </div>

      {contacts.length === 0 ? (
        <p className="empty-inline">
          {t("es", "companies.detail.contactsEmpty")}
        </p>
      ) : (
        <ul className="contact-list">
          {contacts.map((contact) => (
            <li key={contact.id} className="contact-list-item">
              <div>
                <Link href={`/contacts/${contact.id}`} className="entity-link">
                  {contact.name}
                </Link>
                <span className="muted">{contact.email}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
