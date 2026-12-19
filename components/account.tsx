"use client";

import { LoaderCircle, LogOut, Plus } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { enterAccount, leaveAccount } from "@/app/account/actions";
import { fill } from "@/app/i18n";
import { type AccountError, MIN_PASSWORD, type SiteUser } from "@/lib/types";
import { Field, Honeypot } from "./fields";
import { accountChanged, usePageTitle, usePreferences } from "./preferences";
import { Segmented } from "./segmented";

const FIELD_ERRORS: readonly AccountError[] = ["name", "phone", "password"];

/** Регистрация и вход. toSell: форма открылась вместо страницы продажи. */
export function AuthForm({ toSell = false }: { toSell?: boolean }) {
  const { t } = usePreferences();
  const [mode, setMode] = useState<"register" | "login">("register");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [hidden, setHidden] = useState(false);
  const [error, action, pending] = useActionState(async (previous: AccountError | null, form: FormData) => {
    setHidden(false);
    const result = await enterAccount(previous, form).catch(() => "unavailable" as const);
    accountChanged();
    return result;
  }, null);
  usePageTitle(toSell ? "sell" : "account");

  const isNew = mode === "register";
  const shown = hidden ? null : error;
  const text = (code: AccountError) => fill(t.account.errors[code], { min: MIN_PASSWORD });
  const fieldError = (code: AccountError) => (shown === code ? text(code) : undefined);

  return (
    <div className="wrap flex justify-center py-12 lg:py-20">
      <div className="w-full max-w-md">
        <h1 className="heading">{isNew ? t.account.register : t.account.login}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">{toSell ? t.account.sellLead : t.account.lead}</p>
        <div className="mt-8">
          <Segmented
            label={t.account.mode}
            value={mode}
            options={[
              { value: "register", label: t.account.register },
              { value: "login", label: t.account.login },
            ]}
            onChange={(next) => {
              setMode(next);
              // Ошибка относится к прежней форме
              setHidden(true);
            }}
          />
        </div>
        <form action={action} noValidate className="relative mt-4 grid gap-5 rounded-xl border border-line bg-card p-5 sm:p-7">
          <input type="hidden" name="mode" value={mode} />
          {isNew && (
            <>
              <Honeypot />
              <Field label={t.account.name} error={fieldError("name")}>
                {(props) => (
                  <input {...props} name="name" autoComplete="name" maxLength={150} value={name} onChange={(event) => setName(event.target.value)} className="field" />
                )}
              </Field>
            </>
          )}
          <Field label={t.account.phone} error={fieldError("phone")}>
            {(props) => (
              <input
                {...props}
                name="phone"
                type="tel"
                autoComplete="tel"
                maxLength={30}
                placeholder="0555 123 456"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="field"
              />
            )}
          </Field>
          <Field
            key={mode}
            label={t.account.password}
            error={fieldError("password")}
            hint={isNew ? fill(t.account.passwordHint, { min: MIN_PASSWORD }) : undefined}
          >
            {(props) => <input {...props} name="password" type="password" autoComplete={isNew ? "new-password" : "current-password"} maxLength={200} className="field" />}
          </Field>
          {shown && !FIELD_ERRORS.includes(shown) && (
            <p role="alert" className="text-danger">
              {text(shown)}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-70">
            {pending && <LoaderCircle size={18} aria-hidden className="animate-spin" />}
            {isNew ? t.account.submitRegister : t.account.submitLogin}
          </button>
        </form>
      </div>
    </div>
  );
}

export function Account({ user }: { user: SiteUser }) {
  const { t } = usePreferences();
  const [pending, startTransition] = useTransition();
  usePageTitle("account");
  const leave = () =>
    startTransition(async () => {
      await leaveAccount();
      accountChanged();
    });
  return (
    <div className="wrap py-12 lg:py-20">
      <h1 className="heading break-words">{user.fullName}</h1>
      <p className="mt-3 text-lg text-muted tabular-nums">{user.phone}</p>
      <p className="mt-6 max-w-xl text-lg leading-relaxed">{t.account.ready}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/sell" className="btn btn-primary">
          <Plus size={18} aria-hidden />
          {t.nav.sell}
        </Link>
        <button type="button" onClick={leave} disabled={pending} className="btn btn-ghost disabled:opacity-70">
          <LogOut size={18} aria-hidden />
          {t.account.logout}
        </button>
      </div>
    </div>
  );
}
