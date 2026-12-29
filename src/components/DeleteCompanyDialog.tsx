"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteCompanyAction } from "@/app/companies/actions";
import { t, tPlural } from "@/i18n";

function ConfirmDeleteButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="button button-danger" disabled={pending}>
      {pending
        ? t("es", "common.actions.deleting")
        : t("es", "companies.delete.confirm")}
    </button>
  );
}

interface DeleteCompanyDialogProps {
  companyId: string;
  companyName: string;
  activeContactsCount: number;
}

export function DeleteCompanyDialog({
  companyId,
  companyName,
  activeContactsCount,
}: DeleteCompanyDialogProps) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const message =
    activeContactsCount > 0
      ? tPlural("es", "companies.delete.withContacts", activeContactsCount, {
          name: companyName,
        })
      : t("es", "companies.delete.withoutContacts", { name: companyName });

  return (
    <>
      <button
        type="button"
        className="button button-danger-outline"
        onClick={() => setOpen(true)}
      >
        {t("es", "companies.delete.button")}
      </button>

      {open ? (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <h2 id={titleId}>{t("es", "companies.delete.title")}</h2>
            <p>{message}</p>
            <div className="modal-actions">
              <button
                ref={cancelRef}
                type="button"
                className="button button-secondary"
                onClick={() => setOpen(false)}
              >
                {t("es", "companies.delete.cancel")}
              </button>
              <form action={deleteCompanyAction}>
                <input type="hidden" name="id" value={companyId} />
                <ConfirmDeleteButton />
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
