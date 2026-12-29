import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactForm } from "@/components/ContactForm";
import { t } from "@/i18n";
import { getContact, listCompanyOptions } from "@/services/contacts";

export const metadata: Metadata = {
  title: t("es", "contacts.form.editTitle"),
};

interface EditContactPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditContactPage({
  params,
}: EditContactPageProps) {
  const { id } = await params;
  const contact = await getContact(id);
  if (!contact) {
    notFound();
  }
  const companies = await listCompanyOptions();
  const activeCompanyId =
    contact.companyId !== null &&
    companies.some((company) => company.id === contact.companyId)
      ? contact.companyId
      : null;

  return (
    <section className="page page-narrow">
      <div className="page-header">
        <div>
          <h1>{t("es", "contacts.form.editTitle")}</h1>
          <p className="page-description">
            {t("es", "contacts.form.description")}
          </p>
        </div>
      </div>
      <div className="card">
        <ContactForm
          mode="edit"
          companies={companies}
          contact={{
            id: contact.id,
            name: contact.name,
            email: contact.email,
            phone: contact.phone,
            jobTitle: contact.jobTitle,
            notes: contact.notes,
            companyId: activeCompanyId,
          }}
        />
      </div>
    </section>
  );
}
