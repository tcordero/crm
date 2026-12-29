import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompanyForm } from "@/components/CompanyForm";
import { t } from "@/i18n";
import { getCompany } from "@/services/companies";

export const metadata: Metadata = {
  title: t("es", "companies.form.editTitle"),
};

interface EditCompanyPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCompanyPage({
  params,
}: EditCompanyPageProps) {
  const { id } = await params;
  const company = await getCompany(id);
  if (!company) {
    notFound();
  }

  return (
    <section className="page page-narrow">
      <div className="page-header">
        <div>
          <h1>{t("es", "companies.form.editTitle")}</h1>
          <p className="page-description">
            {t("es", "companies.form.description")}
          </p>
        </div>
      </div>
      <div className="card">
        <CompanyForm
          mode="edit"
          company={{
            id: company.id,
            name: company.name,
            domain: company.domain,
            notes: company.notes,
          }}
        />
      </div>
    </section>
  );
}
