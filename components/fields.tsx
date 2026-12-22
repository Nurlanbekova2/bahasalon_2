"use client";

import { ChevronDown, Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import { usePreferences } from "./preferences";

type Control = { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined };

export function Field({ label, error, hint, optional, children }: {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: (props: Control) => React.ReactNode;
}) {
  const { t } = usePreferences();
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm text-muted">
        {label}
        {optional && `, ${t.form.optional}`}
      </label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": note ? `${id}-note` : undefined })}
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? "text-danger" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export function Select({ label, error, optional, children, ...props }: {
  label: string;
  error?: string;
  optional?: boolean;
} & React.ComponentProps<"select">) {
  return (
    <Field label={label} error={error} optional={optional}>
      {(control) => (
        <div className="relative">
          <select {...props} {...control} className="field appearance-none truncate pr-9! font-medium">
            {children}
          </select>
          <ChevronDown size={18} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
        </div>
      )}
    </Field>
  );
}

/** Пароль с кнопкой «показать или скрыть». */
export function PasswordInput(props: React.ComponentProps<"input">) {
  const { t } = usePreferences();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  const label = visible ? t.ui.hidePassword : t.ui.showPassword;
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} autoCapitalize="none" spellCheck={false} className="field pr-12!" />
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => setVisible(!visible)}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-lg text-muted hover:text-fg"
      >
        <Icon size={20} aria-hidden />
      </button>
    </div>
  );
}

/** Поле-ловушка для ботов: люди его не видят. */
export function Honeypot() {
  return (
    <div aria-hidden className="sr-only">
      <input name="website" tabIndex={-1} autoComplete="off" />
    </div>
  );
}
