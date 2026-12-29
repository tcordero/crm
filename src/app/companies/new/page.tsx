import type { Metadata } from "next";
import { CompanyForm } from "@/components/CompanyForm";
import { t } from "@/i18n";

export const metadata: Metadata = {
  title: t("es", "companies.form.createTitle"),
};

export default function NewCompanyPage() {
  return (
    <section className="page page-narrow">
      <div className="page-header">
        <div>
          <h1>{t("es", "companies.form.createTitle")}</h1>
          <p className="page-description">
            {t("es", "companies.form.description")}
          </p>
        </div>
      </div>
      <div className="card">
        <CompanyForm mode="create" />
      </div>
    </section>
  );
}
