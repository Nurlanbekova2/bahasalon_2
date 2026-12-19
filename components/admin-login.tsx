"use client";

import { LoaderCircle, Send } from "lucide-react";
import { startTransition, useActionState, useEffect, useEffectEvent, useState } from "react";
import { login, type LoginState } from "@/app/admin/actions";
import { Field } from "./fields";
import { Logo } from "./header";
import { usePageTitle, usePreferences } from "./preferences";

const CODE_LENGTH = 6;

/** Шесть ячеек поверх одного поля: так работают вставка и подстановка кода с телефона. */
function CodeInput({ value, onChange, disabled, busy }: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  busy: boolean;
}) {
  const { t } = usePreferences();
  return (
    <div className={`group relative ${disabled ? "opacity-40" : ""}`}>
      <input
        name="code"
        aria-label={t.admin.code}
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
        disabled={disabled}
        readOnly={busy}
        autoFocus
        className="absolute inset-0 z-10 w-full cursor-text opacity-0 disabled:cursor-not-allowed"
      />
      <div aria-hidden className="grid grid-cols-6 gap-2 sm:gap-3">
        {Array.from({ length: CODE_LENGTH }, (_, index) => (
          <span
            key={index}
            className={`flex h-14 items-center justify-center rounded-lg border bg-raised text-2xl font-semibold tabular-nums sm:h-16 ${
              index === Math.min(value.length, CODE_LENGTH - 1) ? "border-line group-focus-within:border-accent" : "border-line"
            }`}
          >
            {value[index]}
          </span>
        ))}
      </div>
    </div>
  );
}

export function LoginForm() {
  const { t } = usePreferences();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [state, action, pending] = useActionState(
    async (previous: LoginState, form: FormData): Promise<LoginState> => {
      const next = await login(previous, form).catch((): LoginState => ({ ...previous, error: "unavailable" }));
      if (next.error || next.step !== "code") setCode("");
      return next;
    },
    { step: "password", error: null },
  );
  const { step, error, bot } = state;
  usePageTitle("admin");

  const send = (name: string, value: string) => {
    const form = new FormData();
    form.set(name, value);
    startTransition(() => action(form));
  };
  // «Старт» в боте замечаем сами: каждый ответ «ещё нет» обновляет state и заводит следующую проверку.
  const check = useEffectEvent(() => send("linked", "1"));
  useEffect(() => {
    if (state.step !== "link") return;
    const timer = setTimeout(check, 2000);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <div className="wrap flex min-h-dvh flex-col items-center justify-center gap-8 py-10">
      <Logo />
      <form key={step} action={action} className="grid w-full max-w-md gap-5 rounded-xl bg-card p-6 sm:p-8">
        {step === "password" ? (
          <>
            <h1 className="font-display text-2xl leading-tight font-bold">{t.admin.loginTitle}</h1>
            <Field label={t.admin.email}>
              {(props) => (
                <input
                  {...props}
                  name="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  className="field"
                />
              )}
            </Field>
            <Field label={t.admin.password}>
              {(props) => <input {...props} name="password" type="password" autoComplete="current-password" required className="field" />}
            </Field>
          </>
        ) : (
          <>
            <div className="grid justify-items-center gap-2 text-center">
              <Send size={36} className="mb-2 text-accent" aria-hidden />
              <h1 className="font-display text-2xl leading-tight font-bold">{step === "link" ? t.admin.linkTitle : t.admin.codeTitle}</h1>
              <p className="leading-relaxed text-muted">
                {step === "link" ? t.admin.linkHint.replace("{bot}", `@${bot}`) : t.admin.codeHint}
              </p>
            </div>
            <CodeInput
              value={code}
              disabled={step === "link"}
              busy={pending}
              onChange={(value) => {
                setCode(value);
                // Последняя цифра сразу отправляет код.
                if (value.length === CODE_LENGTH && value !== code) send("code", value);
              }}
            />
          </>
        )}
        {error && (
          <p role="alert" className={`text-danger ${step === "password" ? "" : "text-center"}`}>
            {t.admin.errors[error]}
          </p>
        )}
        {step === "link" ? (
          <p role="status" className="flex items-center justify-center gap-2 text-muted">
            <LoaderCircle size={18} className="animate-spin" aria-hidden />
            {t.admin.linkWait}
          </p>
        ) : (
          <button
            type="submit"
            disabled={pending || (step === "code" && code.length < CODE_LENGTH)}
            className="btn btn-primary disabled:opacity-70"
          >
            {step === "code" ? t.admin.login : t.admin.next}
          </button>
        )}
        {step !== "password" && (
          <button type="button" onClick={() => send("back", "1")} className="btn btn-ghost">
            {t.admin.back}
          </button>
        )}
      </form>
    </div>
  );
}
