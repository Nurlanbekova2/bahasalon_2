"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { fill } from "@/app/i18n";
import { groupDigits, PHONE_COUNTRIES, type PhoneCountry, splitPhone } from "@/lib/phone";
import { usePreferences } from "./preferences";

type Control = {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
  placeholder?: string;
};

/**
 * Телефон с выбором страны (по умолчанию Кыргызстан, +996). Цифр не больше, чем бывает в номере этой страны,
 * они сами разбиваются на группы. В форму уходит полный номер в скрытом поле name: «+996555123456».
 * value и onChange: если номер нужен родителю (форма входа хранит его в состоянии).
 */
export function PhoneInput({
  control,
  name,
  defaultValue = "",
  value,
  onChange,
  required,
  autoComplete = "tel",
}: {
  control: Control;
  name: string;
  defaultValue?: string;
  value?: string;
  onChange?: (phone: string) => void;
  required?: boolean;
  autoComplete?: string;
}) {
  const { t, lang } = usePreferences();
  const [own, setOwn] = useState(() => splitPhone(value ?? defaultValue));
  // Номер от родителя. Страну, выбранную вручную, не теряем: у Казахстана и России общий код +7.
  const parsed = value === undefined || value === "" ? null : splitPhone(value);
  const { country, digits } =
    value === undefined
      ? own
      : !parsed
        ? { ...own, digits: "" }
        : parsed.country.code === own.country.code
          ? { country: own.country, digits: parsed.digits }
          : parsed;
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const regions = new Intl.DisplayNames([lang === "kg" ? "ky" : lang], {
    type: "region",
  });
  // Браузеры по-русски пишут «Киргизия», а принято «Кыргызстан».
  const names = {
    of: (iso: string) => (iso === "KG" ? t.ui.kyrgyzstan : regions.of(iso)),
  };

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => !box.current?.contains(event.target as Node) && setOpen(false);
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const full = digits ? `+${country.code}${digits}` : "";
  const update = (next: { country: PhoneCountry; digits: string }) => {
    setOwn(next);
    onChange?.(next.digits ? `+${next.country.code}${next.digits}` : "");
  };
  const type = (text: string) => {
    let typed = text.replace(/\D/g, "");
    // Местный номер Кыргызстана пишут с нулём впереди: 0555…
    if (country.iso === "KG" && typed.startsWith("0")) typed = typed.slice(1);
    // Вставили номер целиком, с кодом страны (+7 701…, 996 555…): страну берём из него.
    if (text.trim().startsWith("+") || typed.length > country.length) {
      const found = splitPhone(text.trim().startsWith("+") ? text : `+${typed}`);
      if (found.digits && found.digits.length <= found.country.length && found.digits.length + found.country.code.length === typed.length) {
        return update(found);
      }
    }
    update({ country, digits: typed.slice(0, country.length) });
  };

  const short = touched && digits.length > 0 && digits.length < country.length;
  const invalid = control["aria-invalid"] || short;
  const noteId = `${listId}-note`;

  return (
    <div ref={box}>
      <input type="hidden" name={name} value={full} />
      <div className="relative">
        <div
          className={`field phone-field flex items-center gap-2 has-focus-visible:outline-2 has-focus-visible:outline-signal-text ${invalid ? "border-danger!" : ""}`}
        >
          <button
            type="button"
            aria-label={`${t.ui.country}: ${names.of(country.iso)}, +${country.code}`}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen(!open)}
            className="-my-1 -ml-1 flex shrink-0 items-center gap-1 rounded-md px-1 py-1 font-medium tabular-nums hover:bg-raised"
          >
            <span className="text-xs font-bold text-muted">{country.iso}</span>
            <span>+{country.code}</span>
            <ChevronDown size={15} aria-hidden className={`text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
          </button>
          <span aria-hidden className="h-5 w-px shrink-0 bg-line" />
          <input
            ref={input}
            id={control.id}
            type="tel"
            inputMode="numeric"
            autoComplete={autoComplete}
            required={required}
            aria-invalid={invalid}
            aria-describedby={[control["aria-describedby"], short ? noteId : ""].filter(Boolean).join(" ") || undefined}
            placeholder={groupDigits("5551234567890".slice(0, country.length), country.groups)}
            value={groupDigits(digits, country.groups)}
            onChange={(event) => type(event.target.value)}
            onBlur={() => setTouched(true)}
            className="min-w-0 flex-1 bg-transparent tabular-nums outline-none placeholder:text-muted"
          />
        </div>
        {open && (
          <ul
            id={listId}
            role="listbox"
            aria-label={t.ui.country}
            className="absolute inset-x-0 top-full z-50 mt-2 max-h-72 animate-appear overflow-y-auto overscroll-contain rounded-lg border border-line bg-card p-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.6)]"
          >
            {PHONE_COUNTRIES.map((item) => {
              const selected = item.iso === country.iso;
              return (
                <li key={item.iso} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => {
                      update({
                        country: item,
                        digits: digits.slice(0, item.length),
                      });
                      setOpen(false);
                      input.current?.focus();
                    }}
                    className={`flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-raised focus-visible:bg-raised ${selected ? "font-semibold text-fg" : "text-muted hover:text-fg"}`}
                  >
                    <Check size={16} aria-hidden className={`shrink-0 text-accent ${selected ? "" : "invisible"}`} />
                    <span className="flex-1 truncate">{names.of(item.iso)}</span>
                    <span className="tabular-nums">+{item.code}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {short && !control["aria-invalid"] && (
        <p id={noteId} className="mt-1.5 text-sm text-danger">
          {fill(t.ui.phoneDigits, {
            count: country.length,
            code: `+${country.code}`,
          })}
        </p>
      )}
    </div>
  );
}
