import Link from "next/link";
import { formatNumber, t } from "@/i18n";

interface PaginationProps {
  basePath: string;
  page: number;
  totalPages: number;
  query: string;
}

function pageHref(
  basePath: string,
  targetPage: number,
  query: string,
): string {
  const params = new URLSearchParams();
  if (query !== "") {
    params.set("q", query);
  }
  if (targetPage > 1) {
    params.set("page", String(targetPage));
  }
  const queryString = params.toString();
  return queryString === "" ? basePath : `${basePath}?${queryString}`;
}

export function Pagination({
  basePath,
  page,
  totalPages,
  query,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      className="pagination"
      aria-label={t("es", "common.pagination.ariaLabel")}
    >
      {page > 1 ? (
        <Link
          href={pageHref(basePath, page - 1, query)}
          className="button button-secondary"
          aria-label={t("es", "common.pagination.previousAria")}
        >
          {t("es", "common.actions.previous")}
        </Link>
      ) : (
        <span
          className="button button-secondary is-disabled"
          aria-disabled="true"
        >
          {t("es", "common.actions.previous")}
        </span>
      )}

      <span className="pagination-info">
        {t("es", "common.pagination.pageInfo", {
          page: formatNumber("es", page),
          totalPages: formatNumber("es", totalPages),
        })}
      </span>

      {page < totalPages ? (
        <Link
          href={pageHref(basePath, page + 1, query)}
          className="button button-secondary"
          aria-label={t("es", "common.pagination.nextAria")}
        >
          {t("es", "common.actions.next")}
        </Link>
      ) : (
        <span
          className="button button-secondary is-disabled"
          aria-disabled="true"
        >
          {t("es", "common.actions.next")}
        </span>
      )}
    </nav>
  );
}
