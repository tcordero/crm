import Link from "next/link";
import { t } from "@/i18n";

export default function CompanyNotFound() {
  return (
    <section className="page page-narrow">
      <div className="empty-state">
        <h1>{t("es", "companies.notFound.title")}</h1>
        <p>{t("es", "companies.notFound.description")}</p>
        <Link href="/companies" className="button button-primary">
          {t("es", "companies.notFound.back")}
        </Link>
      </div>
    </section>
  );
}
