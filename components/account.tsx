"use client";

import { CircleCheck, Clock, LoaderCircle, LogOut, Plus, ReceiptText, XCircle } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { enterAccount, leaveAccount } from "@/app/account/actions";
import { fill } from "@/app/i18n";
import { LISTING_PRICE_KGS } from "@/lib/catalog";
import { formatDay } from "@/lib/format";
import { formatNumber } from "@/lib/format";
import { type AccountError, MIN_PASSWORD, type MyListing, type Receipt, type SiteUser } from "@/lib/types";
import { Field, Honeypot, PasswordChecklist, PasswordInput } from "./fields";
import { PaymentButton } from "./payment";
import { receiptNumber } from "./receipt";
import { accountChanged, usePageTitle, usePreferences } from "./preferences";
import { Segmented } from "./segmented";

const FIELD_ERRORS: readonly AccountError[] = ["name", "phone", "password"];

/** Фирменный знак Google: его цвета менять нельзя. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** Регистрация и вход. next: куда посетитель попадёт потом. googleFailed: Google вернул ошибку. */
export function AuthForm({ next, googleFailed = false }: { next: string; googleFailed?: boolean }) {
  const { t } = usePreferences();
  const [mode, setMode] = useState<"register" | "login">("register");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  // null: пароль ещё не начинали вводить.
  const [password, setPassword] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [error, action, pending] = useActionState(async (previous: AccountError | null, form: FormData) => {
    setHidden(false);
    const result = await enterAccount(previous, form).catch(() => "unavailable" as const);
    accountChanged();
    return result;
  }, googleFailed ? "google" : null);
  usePageTitle(next === "/sell" ? "sell" : "account");

  const isNew = mode === "register";
  const shown = hidden ? null : error;
  const text = (code: AccountError) => fill(t.account.errors[code], { min: MIN_PASSWORD });
  const fieldError = (code: AccountError) => (shown === code ? text(code) : undefined);

  return (
    <div className="wrap flex justify-center py-12 lg:py-20">
      <div className="w-full max-w-md">
        <h1 className="heading">{isNew ? t.account.register : t.account.login}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">{next === "/sell" ? t.account.sellLead : next === "/account" ? t.account.lead : t.account.payLead}</p>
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
              // Поле пароля пересоздаётся пустым.
              setPassword(null);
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
          <Field key={mode} label={t.account.password} error={fieldError("password")}>
            {(props) => (
              <PasswordInput
                {...props}
                name="password"
                autoComplete={isNew ? "new-password" : "current-password"}
                maxLength={200}
                onChange={(event) => setPassword(event.target.value)}
              />
            )}
          </Field>
          {/* Появляется с первого символа и больше не прячется, даже если пароль стереть. */}
          {isNew && password !== null && (
            <PasswordChecklist
              title={t.account.passwordRules}
              rules={[{ label: fill(t.account.passwordHint, { min: MIN_PASSWORD }), ok: password.length >= MIN_PASSWORD }]}
            />
          )}
          {shown && !FIELD_ERRORS.includes(shown) && (
            <p role="alert" className="text-danger">
              {text(shown)}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-70">
            {pending && <LoaderCircle size={18} aria-hidden className="animate-spin" />}
            {isNew ? t.account.submitRegister : t.account.submitLogin}
          </button>
          <p className="flex items-center gap-4 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{t.account.or}</p>
          {/* Обычная ссылка: Link запросил бы адрес заранее и начал вход без нажатия. */}
          <a href={`/api/auth/google?next=${next}`} className="btn btn-ghost">
            <GoogleMark />
            {t.account.google}
          </a>
        </form>
      </div>
    </div>
  );
}

/** Объявление продавца: после одобрения здесь оплачивается размещение. */
function MyListingRow({ listing }: { listing: MyListing }) {
  const { t, money } = usePreferences();
  const text = t.account.listings;
  const awaitingPayment = listing.status === "approved" && !listing.published;
  const [Icon, label, tone] =
    listing.status === "pending" ? [Clock, text.pending, "text-muted"]
    : listing.status === "rejected" ? [XCircle, text.rejected, "text-danger"]
    : listing.published ? [CircleCheck, text.published, "text-ok"]
    : [Clock, text.awaitingPayment, "text-warn"];
  return (
    <li className="flex flex-col gap-4 rounded-xl bg-card p-4 sm:flex-row sm:items-center sm:p-5">
      {listing.image && (
        // eslint-disable-next-line @next/next/no-img-element -- фото до публикации видит только продавец
        <img src={listing.image} alt="" loading="lazy" className="h-24 w-36 shrink-0 rounded-lg bg-raised object-cover" />
      )}
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-lg leading-tight font-bold break-words">
          {listing.title}, {money(listing.priceUsd)}
        </h3>
        <p className={`mt-2 flex items-center gap-1.5 text-sm font-medium ${tone}`}>
          <Icon size={16} aria-hidden />
          {label}
        </p>
        {awaitingPayment && <p className="mt-1 text-sm text-muted">{fill(text.payHint, { price: `${LISTING_PRICE_KGS} ${t.format.som}` })}</p>}
        <p className="mt-1 text-sm text-muted">
          {t.admin.submitted}: {formatDay(listing.createdAt, t)}
        </p>
      </div>
      <div className="shrink-0">
        {awaitingPayment ? (
          <PaymentButton carId={listing.id} listing="PLACEMENT" />
        ) : (
          listing.published &&
          listing.status === "approved" && (
            <Link href={`/cars/${listing.id}`} className="btn btn-ghost">
              {text.open}
            </Link>
          )
        )}
      </div>
    </li>
  );
}

type ReceiptRow = Pick<Receipt, "id" | "item" | "title" | "amountKgs" | "paidAt">;

export function Account({ user, listings, receipts }: { user: SiteUser; listings: MyListing[]; receipts: ReceiptRow[] }) {
  const { t, lang } = usePreferences();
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
      <p className="mt-3 text-lg text-muted break-words tabular-nums">{user.phone ?? user.email}</p>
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
      {listings.length > 0 && (
        <section aria-labelledby="my-listings" className="mt-12 max-w-4xl">
          <h2 id="my-listings" className="font-display text-2xl font-bold">
            {t.account.listings.title}
          </h2>
          <ul className="mt-5 grid gap-4">
            {listings.map((listing) => (
              <MyListingRow key={listing.id} listing={listing} />
            ))}
          </ul>
        </section>
      )}
      {receipts.length > 0 && (
        <section aria-labelledby="my-receipts" className="mt-12 max-w-4xl">
          <h2 id="my-receipts" className="font-display text-2xl font-bold">
            {t.receipt.mine}
          </h2>
          <ul className="mt-5 grid gap-3">
            {receipts.map((receipt) => (
              <li key={receipt.id} className="flex flex-col gap-3 rounded-xl bg-card p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words">{fill(t.receipt.items[receipt.item], { car: receipt.title })}</p>
                  <p className="mt-1 text-sm text-muted tabular-nums">
                    № {receiptNumber(receipt.id)} · {receipt.paidAt} · {formatNumber(receipt.amountKgs, lang)} {t.format.som}
                  </p>
                </div>
                <Link href={`/receipt/${receipt.id}`} className="btn btn-ghost shrink-0">
                  <ReceiptText size={18} aria-hidden />
                  {t.receipt.open}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
