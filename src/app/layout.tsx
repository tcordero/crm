import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ACTIVE_LOCALE, t } from "@/i18n";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: t("es", "common.appName"),
    template: `%s · ${t("es", "common.appName")}`,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={ACTIVE_LOCALE}>
      <body>
        <header className="site-header">
          <div className="container header-inner">
            <Link href="/companies" className="brand">
              {t("es", "common.appName")}
            </Link>
            <nav
              className="main-nav"
              aria-label={t("es", "common.nav.ariaLabel")}
            >
              <Link href="/companies">{t("es", "common.nav.companies")}</Link>
              <Link href="/contacts">{t("es", "common.nav.contacts")}</Link>
            </nav>
          </div>
        </header>
        <main className="container main-content">{children}</main>
      </body>
    </html>
  );
}
