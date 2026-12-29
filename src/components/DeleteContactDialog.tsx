"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteContactAction } from "@/app/contacts/actions";
import { t } from "@/i18n";

function ConfirmDeleteButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="button button-danger" disabled={pending}>
      {pending
        ? t("es", "common.actions.deleting")
        : t("es", "contacts.delete.confirm")}
    </button>
  );
}

interface DeleteContactDialogProps {
  contactId: string;
  contactName: string;
}

export function DeleteContactDialog({
  contactId,
  contactName,
}: DeleteContactDialogProps) {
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

  return (
    <>
      <button
        type="button"
        className="button button-danger-outline"
        onClick={() => setOpen(true)}
      >
        {t("es", "contacts.delete.button")}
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
            <h2 id={titleId}>{t("es", "contacts.delete.title")}</h2>
            <p>
              {t("es", "contacts.delete.confirmText", { name: contactName })}
            </p>
            <div className="modal-actions">
              <button
                ref={cancelRef}
                type="button"
                className="button button-secondary"
                onClick={() => setOpen(false)}
              >
                {t("es", "contacts.delete.cancel")}
              </button>
              <form action={deleteContactAction}>
                <input type="hidden" name="id" value={contactId} />
                <ConfirmDeleteButton />
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
