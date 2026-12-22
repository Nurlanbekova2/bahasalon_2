"use client";

import { ChevronDown, Circle, CircleCheck, Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import { usePreferences } from "./preferences";

/** placeholder: " " нужен CSS, чтобы понять, пустое ли поле; свой пример поля можно передать поверх. */
type Control = { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined; placeholder: string };

/**
 * Поле с плавающей подписью: в пустом поле подпись стоит внутри, при фокусе или вводе
 * уменьшается и уходит вверх, но не исчезает. Пример значения виден только в фокусе.
 */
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
      <div className="float-field">
        {children({ id, "aria-invalid": Boolean(error), "aria-describedby": note ? `${id}-note` : undefined, placeholder: " " })}
        <label htmlFor={id} className="float-label">
          {label}
          {optional && `, ${t.form.optional}`}
        </label>
      </div>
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

/** Пароль с кнопкой «показать или скрыть». Переключение не трогает значение и курсор. */
export function PasswordInput(props: React.ComponentProps<"input">) {
  const { t } = usePreferences();
  const [visible, setVisible] = useState(false);
  const label = visible ? t.ui.hidePassword : t.ui.showPassword;
  const icon = "absolute transition duration-150 ease-out";
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} autoCapitalize="none" spellCheck={false} className="field pr-12!" />
      <button
        type="button"
        aria-label={label}
        aria-pressed={visible}
        title={label}
        // Фокус остаётся в поле, иначе на телефоне спрячется клавиатура.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setVisible(!visible)}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-lg text-muted hover:text-fg"
      >
        <Eye size={20} aria-hidden className={`${icon} ${visible ? "scale-75 opacity-0" : "opacity-100"}`} />
        <EyeOff size={20} aria-hidden className={`${icon} ${visible ? "opacity-100" : "scale-75 opacity-0"}`} />
      </button>
    </div>
  );
}

/** Требования к паролю: отмечаются по мере ввода и не прячутся после ошибки. */
export function PasswordChecklist({ title, rules }: { title: string; rules: { label: string; ok: boolean }[] }) {
  const { t } = usePreferences();
  return (
    <div className="animate-appear -mt-2">
      <p className="sr-only">{title}</p>
      <ul aria-live="polite" className="grid gap-1 text-sm">
        {rules.map((rule) => (
          <li key={rule.label} className={`flex items-center gap-2 transition-colors ${rule.ok ? "text-ok" : "text-muted"}`}>
            {rule.ok ? <CircleCheck size={16} aria-hidden /> : <Circle size={16} aria-hidden />}
            {rule.label}
            <span className="sr-only">: {rule.ok ? t.account.ruleDone : t.account.ruleTodo}</span>
          </li>
        ))}
      </ul>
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
