export type CompanyFormField = "name" | "domain" | "notes" | "form";

export type CompanyFormState = {
  errors: Partial<Record<CompanyFormField, string>>;
};

export const initialCompanyFormState: CompanyFormState = {
  errors: {},
};
