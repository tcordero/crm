import Link from "next/link";
import { t } from "@/i18n";

interface SearchFormProps {
  action: string;
  query: string;
  label: string;
  placeholder: string;
  id: string;
}

export function SearchForm({
  action,
  query,
  label,
  placeholder,
  id,
}: SearchFormProps) {
  return (
    <form action={action} method="get" className="search-form" role="search">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="search"
        name="q"
        defaultValue={query}
        placeholder={placeholder}
        autoComplete="off"
      />
      <button type="submit" className="button button-primary">
        {t("es", "common.actions.search")}
      </button>
      {query !== "" ? (
        <Link
          href={action}
          className="button button-ghost"
          aria-label={t("es", "common.search.clearAria")}
        >
          {t("es", "common.actions.clear")}
        </Link>
      ) : null}
    </form>
  );
}
