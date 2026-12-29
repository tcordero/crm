import Link from "next/link";
import { t } from "@/i18n";

export default function RootNotFound() {
  return (
    <section className="page page-narrow">
      <div className="empty-state">
        <h1>{t("es", "common.notFound.title")}</h1>
        <p>{t("es", "common.notFound.description")}</p>
        <Link href="/companies" className="button button-primary">
          {t("es", "common.notFound.backToCompanies")}
        </Link>
      </div>
    </section>
  );
}
