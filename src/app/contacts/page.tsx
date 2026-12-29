import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/Pagination";
import { SearchForm } from "@/components/SearchForm";
import { formatNumber, t } from "@/i18n";
import { firstParam, type SearchParamsRecord } from "@/lib/search-params";
import { listContacts } from "@/services/contacts";

export const metadata: Metadata = {
  title: t("es", "contacts.list.title"),
};

interface ContactsPageProps {
  searchParams: Promise<SearchParamsRecord>;
}

export default async function ContactsPage({
  searchParams,
}: ContactsPageProps) {
  const params = await searchParams;
  const result = await listContacts({
    q: firstParam(params.q),
    page: firstParam(params.page),
  });
  const hasQuery = result.query !== "";

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>{t("es", "contacts.list.title")}</h1>
          <p className="page-description">
            {t("es", "contacts.list.description")}
          </p>
        </div>
        <Link href="/contacts/new" className="button button-primary">
          {t("es", "common.actions.createContact")}
        </Link>
      </div>

      <SearchForm
        action="/contacts"
        query={result.query}
        label={t("es", "contacts.list.searchLabel")}
        placeholder={t("es", "common.placeholders.searchContacts")}
        id="contacts-search"
      />

      {result.total === 0 ? (
        <div className="empty-state">
          <h2>
            {hasQuery
              ? t("es", "contacts.list.noResults")
              : t("es", "contacts.list.empty")}
          </h2>
          <p>
            {hasQuery
              ? t("es", "contacts.list.noResultsDescription")
              : t("es", "contacts.list.emptyDescription")}
          </p>
          {!hasQuery ? (
            <Link href="/contacts/new" className="button button-primary">
              {t("es", "common.actions.createContact")}
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <p className="results-count">
            {t("es", "common.resultsCount", {
              total: formatNumber("es", result.total),
            })}
          </p>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("es", "contacts.list.columnName")}</th>
                  <th>{t("es", "contacts.list.columnEmail")}</th>
                  <th>{t("es", "contacts.list.columnPhone")}</th>
                  <th>{t("es", "contacts.list.columnCompany")}</th>
                  <th className="actions-column">
                    {t("es", "contacts.list.columnActions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((contact) => (
                  <tr key={contact.id}>
                    <td>
                      <Link
                        href={`/contacts/${contact.id}`}
                        className="entity-link"
                        aria-label={t("es", "contacts.list.viewAria", {
                          name: contact.name,
                        })}
                      >
                        {contact.name}
                      </Link>
                    </td>
                    <td>{contact.email}</td>
                    <td>
                      {contact.phone ?? (
                        <span className="muted">
                          {t("es", "common.emptyValue")}
                        </span>
                      )}
                    </td>
                    <td>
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
                    </td>
                    <td className="actions-cell">
                      <Link
                        href={`/contacts/${contact.id}`}
                        className="button button-small button-secondary"
                      >
                        {t("es", "common.actions.view")}
                      </Link>
                      <Link
                        href={`/contacts/${contact.id}/edit`}
                        className="button button-small button-secondary"
                        aria-label={t("es", "contacts.list.editAria", {
                          name: contact.name,
                        })}
                      >
                        {t("es", "common.actions.edit")}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            basePath="/contacts"
            page={result.page}
            totalPages={result.totalPages}
            query={result.query}
          />
        </>
      )}
    </section>
  );
}
