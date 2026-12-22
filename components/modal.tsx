"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { usePreferences } from "./preferences";

/**
 * Модальное окно на <dialog>: фокус остаётся внутри, Esc и крестик закрывают его.
 * dirty: в форме есть несохранённые изменения, перед закрытием спросим.
 */
export function Modal({ open, title, onClose, dirty = false, size = "md", children }: {
  open: boolean;
  title: string;
  onClose: () => void;
  dirty?: boolean;
  size?: "sm" | "md";
  children: React.ReactNode;
}) {
  const { t } = usePreferences();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const requestClose = () => {
    if (dirty && !window.confirm(t.ui.discard)) return;
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Esc: решаем сами, чтобы не потерять несохранённое.
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        // Нажатие на затемнение вокруг окна.
        if (event.target === event.currentTarget) requestClose();
      }}
      className={`modal m-auto w-[calc(100%-2rem)] rounded-xl border border-line bg-card p-0 text-fg backdrop:bg-black/60 ${size === "sm" ? "max-w-md" : "max-w-2xl"}`}
    >
      {open && (
        <div className="p-5 sm:p-7">
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 id={titleId} className="font-display text-xl leading-tight font-bold text-balance">
              {title}
            </h2>
            <button
              type="button"
              onClick={requestClose}
              aria-label={t.ui.close}
              className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-raised hover:text-fg"
            >
              <X size={20} aria-hidden />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** Подтверждение необратимого удаления: кнопка называет действие, а не «OK». */
export function ConfirmDelete({ open, title, text, confirm, cancel, pending, error, onConfirm, onClose }: {
  open: boolean;
  title: string;
  text: string;
  confirm: string;
  cancel: string;
  pending: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose} size="sm">
      <p className="leading-relaxed text-muted">{text}</p>
      {error && (
        <p role="alert" className="mt-4 text-danger">
          {error}
        </p>
      )}
      <div className="mt-7 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onClose} className="btn btn-ghost">
          {cancel}
        </button>
        <button type="button" disabled={pending} onClick={onConfirm} className="btn btn-danger disabled:opacity-70">
          {confirm}
        </button>
      </div>
    </Modal>
  );
}
