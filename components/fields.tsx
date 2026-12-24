"use client";

import { Check, ChevronDown, Circle, CircleCheck, Eye, EyeOff } from "lucide-react";
import { Children, Fragment, isValidElement, useEffect, useId, useRef, useState } from "react";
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

type Option = { value: string; label: string; disabled: boolean };

const textOf = (node: React.ReactNode): string =>
  Children.toArray(node).map((child) => (typeof child === "string" || typeof child === "number" ? String(child) : "")).join("");

/** <option> из детей Select, как их понимает браузер: без value значением служит текст. */
function optionsOf(children: React.ReactNode): Option[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<React.ComponentProps<"option">>(child)) return [];
    if (child.type === Fragment) return optionsOf((child.props as { children?: React.ReactNode }).children);
    if (child.type !== "option") return [];
    const label = textOf(child.props.children);
    return [{ value: child.props.value === undefined ? label : String(child.props.value), label, disabled: Boolean(child.props.disabled) }];
  });
}

/**
 * Выпадающий список в стиле сайта. Снаружи как обычный <select>: те же <option>, value или defaultValue, name и onChange.
 * Внутри остаётся невидимый настоящий <select>: его читает форма (FormData, required), а onChange приходит от него.
 */
export function Select({ label, error, optional, children, value, defaultValue, onChange, disabled, ...props }: {
  label: string;
  error?: string;
  optional?: boolean;
} & React.ComponentProps<"select">) {
  const options = optionsOf(children);
  const [own, setOwn] = useState(() => String(defaultValue ?? options[0]?.value ?? ""));
  const current = value === undefined ? own : String(value);
  const chosen = options.find((option) => option.value === current) ?? options[0];
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const native = useRef<HTMLSelectElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => !box.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  // Выбранный пункт должен быть виден, когда список длинный.
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, listId]);

  const show = () => {
    const rect = button.current?.getBoundingClientRect();
    // Внизу экрана мало места: открываем вверх.
    setUp(Boolean(rect && window.innerHeight - rect.bottom < 300 && rect.top > window.innerHeight - rect.bottom));
    setActive(Math.max(0, options.findIndex((option) => option.value === current)));
    setOpen(true);
  };
  const pick = (option: Option) => {
    if (option.disabled) return;
    setOpen(false);
    button.current?.focus();
    if (option.value === current) return;
    setOwn(option.value);
    const select = native.current;
    if (!select) return;
    select.value = option.value;
    // Событие настоящего <select>: так onChange, onInput формы и FormData видят выбор.
    select.dispatchEvent(new Event("change", { bubbles: true }));
    select.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const step = (from: number, by: number) => {
    for (let index = from + by; index >= 0 && index < options.length; index += by) if (!options[index].disabled) return index;
    return from;
  };
  const keys = (event: React.KeyboardEvent) => {
    const { key } = event;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
        event.preventDefault();
        show();
      }
      return;
    }
    if (key === "Escape" || key === "Tab") {
      if (key === "Escape") event.preventDefault();
      setOpen(false);
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      setActive(step(active, key === "ArrowDown" ? 1 : -1));
    } else if (key === "Home" || key === "End") {
      event.preventDefault();
      setActive(key === "Home" ? step(-1, 1) : step(options.length, -1));
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (options[active]) pick(options[active]);
    } else if (key.length === 1) {
      // Первая буква: переход к пункту на эту букву.
      const found = options.findIndex((option, index) => index > active && option.label.toLowerCase().startsWith(key.toLowerCase()));
      const first = options.findIndex((option) => option.label.toLowerCase().startsWith(key.toLowerCase()));
      if (found >= 0 || first >= 0) setActive(found >= 0 ? found : first);
    }
  };

  return (
    <Field label={label} error={error} optional={optional}>
      {(control) => (
        <div ref={box} className="relative">
          <select
            {...props}
            ref={native}
            {...(value === undefined ? { defaultValue } : { value })}
            onChange={(event) => {
              setOwn(event.target.value);
              onChange?.(event);
            }}
            disabled={disabled}
            tabIndex={-1}
            aria-hidden
            className="pointer-events-none absolute inset-0 size-full opacity-0"
          >
            {children}
          </select>
          <button
            ref={button}
            type="button"
            id={control.id}
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={open ? `${listId}-${active}` : undefined}
            aria-invalid={control["aria-invalid"]}
            aria-describedby={control["aria-describedby"]}
            disabled={disabled}
            onClick={() => (open ? setOpen(false) : show())}
            onKeyDown={keys}
            className="field relative flex items-center pr-10! text-left font-medium disabled:opacity-60 aria-expanded:border-primary"
          >
            <span className="block truncate">{chosen?.label ?? "\u00a0"}</span>
            <ChevronDown
              size={18}
              aria-hidden
              className={`pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`}
            />
          </button>
          {open && (
            <ul
              id={listId}
              role="listbox"
              aria-label={label}
              className={`absolute inset-x-0 z-50 max-h-72 animate-appear overflow-y-auto overscroll-contain rounded-lg border border-line bg-card p-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.6)] ${up ? "bottom-full mb-2" : "top-full mt-2"}`}
            >
              {options.map((option, index) => {
                const selected = option.value === current;
                return (
                  <li
                    key={`${option.value}-${index}`}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={selected}
                    aria-disabled={option.disabled || undefined}
                    onPointerEnter={() => setActive(index)}
                    // Фокус остаётся на кнопке, иначе список закроется раньше выбора.
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => pick(option)}
                    className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 py-2 ${index === active ? "bg-raised" : ""} ${selected ? "font-semibold text-fg" : "text-muted"} ${option.disabled ? "cursor-not-allowed opacity-50" : "hover:text-fg"}`}
                  >
                    <Check size={16} aria-hidden className={`shrink-0 text-accent ${selected ? "" : "invisible"}`} />
                    <span className="truncate">{option.label}</span>
                  </li>
                );
              })}
            </ul>
          )}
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
