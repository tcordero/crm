import Link from "next/link";
import { t } from "@/i18n";

export default function ContactNotFound() {
  return (
    <section className="page page-narrow">
      <div className="empty-state">
        <h1>{t("es", "contacts.notFound.title")}</h1>
        <p>{t("es", "contacts.notFound.description")}</p>
        <Link href="/contacts" className="button button-primary">
          {t("es", "contacts.notFound.back")}
        </Link>
      </div>
    </section>
  );
}
