export type ContactFormField =
  | "name"
  | "email"
  | "phone"
  | "jobTitle"
  | "companyId"
  | "notes"
  | "form";

export type ContactFormState = {
  errors: Partial<Record<ContactFormField, string>>;
};

export const initialContactFormState: ContactFormState = {
  errors: {},
};
