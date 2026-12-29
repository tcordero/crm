import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { t } from "@/i18n";
import { firstParam, type SearchParamsRecord } from "@/lib/search-params";
import { listCompanyOptions } from "@/services/contacts";

export const metadata: Metadata = {
  title: t("es", "contacts.form.createTitle"),
};

interface NewContactPageProps {
  searchParams: Promise<SearchParamsRecord>;
}

export default async function NewContactPage({
  searchParams,
}: NewContactPageProps) {
  const params = await searchParams;
  const companies = await listCompanyOptions();
  const requestedCompanyId = firstParam(params.companyId);
  const presetCompanyId = companies.some(
    (company) => company.id === requestedCompanyId,
  )
    ? requestedCompanyId
    : null;

  return (
    <section className="page page-narrow">
      <div className="page-header">
        <div>
          <h1>{t("es", "contacts.form.createTitle")}</h1>
          <p className="page-description">
            {t("es", "contacts.form.description")}
          </p>
        </div>
      </div>
      <div className="card">
        <ContactForm
          mode="create"
          companies={companies}
          presetCompanyId={presetCompanyId}
        />
      </div>
    </section>
  );
}
