import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/Pagination";
import { SearchForm } from "@/components/SearchForm";
import { formatNumber, t } from "@/i18n";
import { firstParam, type SearchParamsRecord } from "@/lib/search-params";
import { listCompanies } from "@/services/companies";

export const metadata: Metadata = {
  title: t("es", "companies.list.title"),
};

interface CompaniesPageProps {
  searchParams: Promise<SearchParamsRecord>;
}

export default async function CompaniesPage({
  searchParams,
}: CompaniesPageProps) {
  const params = await searchParams;
  const result = await listCompanies({
    q: firstParam(params.q),
    page: firstParam(params.page),
  });
  const hasQuery = result.query !== "";

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>{t("es", "companies.list.title")}</h1>
          <p className="page-description">
            {t("es", "companies.list.description")}
          </p>
        </div>
        <Link href="/companies/new" className="button button-primary">
          {t("es", "common.actions.createCompany")}
        </Link>
      </div>

      <SearchForm
        action="/companies"
        query={result.query}
        label={t("es", "companies.list.searchLabel")}
        placeholder={t("es", "common.placeholders.searchCompanies")}
        id="companies-search"
      />

      {result.total === 0 ? (
        <div className="empty-state">
          <h2>
            {hasQuery
              ? t("es", "companies.list.noResults")
              : t("es", "companies.list.empty")}
          </h2>
          <p>
            {hasQuery
              ? t("es", "companies.list.noResultsDescription")
              : t("es", "companies.list.emptyDescription")}
          </p>
          {!hasQuery ? (
            <Link href="/companies/new" className="button button-primary">
              {t("es", "common.actions.createCompany")}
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
                  <th>{t("es", "companies.list.columnName")}</th>
                  <th>{t("es", "companies.list.columnDomain")}</th>
                  <th className="actions-column">
                    {t("es", "companies.list.columnActions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((company) => (
                  <tr key={company.id}>
                    <td>
                      <Link
                        href={`/companies/${company.id}`}
                        className="entity-link"
                        aria-label={t("es", "companies.list.viewAria", {
                          name: company.name,
                        })}
                      >
                        {company.name}
                      </Link>
                    </td>
                    <td>
                      {company.domain ?? (
                        <span className="muted">
                          {t("es", "common.emptyValue")}
                        </span>
                      )}
                    </td>
                    <td className="actions-cell">
                      <Link
                        href={`/companies/${company.id}`}
                        className="button button-small button-secondary"
                      >
                        {t("es", "common.actions.view")}
                      </Link>
                      <Link
                        href={`/companies/${company.id}/edit`}
                        className="button button-small button-secondary"
                        aria-label={t("es", "companies.list.editAria", {
                          name: company.name,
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
            basePath="/companies"
            page={result.page}
            totalPages={result.totalPages}
            query={result.query}
          />
        </>
      )}
    </section>
  );
}
