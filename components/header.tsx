"use client";

import { ChevronDown, Heart, Menu, MessageCircle, Moon, Plus, Sun, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { LANGUAGES } from "@/app/i18n";
import { formatPhone, normalizePhone, whatsappHref } from "@/lib/format";
import { useAccountName, useFavorites, usePreferences } from "./preferences";

export function Logo() {
  const { t } = usePreferences();
  return (
    <Link href="/" aria-label={`${t.brand} 777`} className="inline-flex shrink-0 flex-col items-center rounded leading-none">
      <svg aria-hidden viewBox="0 0 120 22" className="h-4 w-auto text-accent" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
        <path d="M3 19C12 12 24 11 34 10C46 3 66 1 82 8C96 9 110 11 117 18" />
        <path d="M42 11C52 6.5 64 6 75 10" strokeWidth="1.8" />
      </svg>
      <span className="-mt-0.5 text-[1.35rem] font-extrabold tracking-tight uppercase">
        {t.brand} <span className="text-accent">777</span>
      </span>
    </Link>
  );
}

/** Компактный список: видна короткая метка, а поверх неё лежит прозрачный системный select. */
function Dropdown<T extends string>({ label, value, short, options, onChange }: {
  label: string;
  value: T;
  short: string;
  options: readonly { value: T; name: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <span className="relative inline-flex h-11 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-muted transition-colors hover:bg-raised hover:text-fg has-focus-visible:outline-2 has-focus-visible:outline-signal-text">
      <span aria-hidden>{short}</span>
      <ChevronDown size={15} aria-hidden />
      <select
        aria-label={label}
        title={label}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="absolute inset-0 size-full bg-card text-base text-fg opacity-0"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.name}
          </option>
        ))}
      </select>
    </span>
  );
}

export function Switches({ className = "" }: { className?: string }) {
  const { t, lang, setLang, currency, setCurrency, rate, theme, setTheme } = usePreferences();
  const themeLabel = theme === "dark" ? t.ui.toLight : t.ui.toDark;
  return (
    <div className={`items-center ${className}`}>
      <Dropdown
        label={t.ui.language}
        value={lang}
        short={LANGUAGES.find((language) => language.value === lang)?.label ?? ""}
        options={LANGUAGES}
        onChange={setLang}
      />
      {rate && (
        <Dropdown
          label={t.ui.currency}
          value={currency}
          short={currency}
          options={[
            { value: "USD", name: "USD, $" },
            { value: "KGS", name: `KGS, ${t.format.som}` },
          ]}
          onChange={setCurrency}
        />
      )}
      <button
        type="button"
        aria-label={themeLabel}
        title={themeLabel}
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="grid size-11 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-fg"
      >
        {theme === "dark" ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
      </button>
    </div>
  );
}

function useLinks() {
  const { t } = usePreferences();
  return [
    { href: "/", label: t.nav.home },
    { href: "/catalog", label: t.nav.catalog },
    { href: "/credit", label: t.nav.credit },
    { href: "/trade-in", label: t.nav.tradeIn },
    { href: "/branches", label: t.nav.branches },
    { href: "/about", label: t.nav.about },
  ];
}

function NavLinks({ pathname = "", itemClass }: { pathname?: string; itemClass: string}) {
  return useLinks().map(({ href, label }) => (
    <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} className={itemClass}>
      {label}
    </Link>
  ));
}

/** Адрес динамических страниц на сервере неизвестен, поэтому подсветка раздела приходит отдельно. */
function Nav(props: { itemClass: string}) {
  return (
    <Suspense fallback={<NavLinks {...props} />}>
      <ActiveNav {...props} />
    </Suspense>
  );
}
function ActiveNav(props: { itemClass: string}) {
  return <NavLinks {...props} pathname={usePathname()} />;
}

/** «Продать авто» видят только вошедшие, остальным предлагаем войти. */
function AccountButton({ className }: { className: string }) {
  const { t } = usePreferences();
  return useAccountName() ? (
    <Link href="/sell" className={`btn btn-primary ${className}`}>
      <Plus size={18} aria-hidden />
      {t.nav.sell}
    </Link>
  ) : (
    <Link href="/account" className={`btn btn-primary ${className}`}>
      <UserRound size={18} aria-hidden />
      {t.nav.login}
    </Link>
  );
}

export function Header({ phone }: { phone: string | null }) {
  const { t } = usePreferences();
  const { ids } = useFavorites();
  const name = useAccountName();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      onClick={(event) => (event.target as Element).closest("a") && setOpen(false)}
      className="sticky top-0 z-40 border-b border-line bg-bg"
    >
      <div className="wrap flex h-16 items-center gap-2">
        <Logo />
        <nav aria-label={t.ui.sections} className="mx-auto hidden xl:flex">
          <Nav itemClass="rounded-md px-2.5 py-2 font-medium whitespace-nowrap text-fg transition-colors hover:text-accent aria-[current=page]:text-accent! aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8" />
        </nav>
        <Switches className="ml-auto hidden md:flex xl:ml-0" />
        <Link
          href="/catalog?saved=1"
          aria-label={`${t.nav.saved}: ${ids.length}`}
          title={t.nav.saved}
          className="relative ml-auto grid size-11 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-fg md:ml-0"
        >
          <Heart size={20} aria-hidden />
          {ids.length > 0 && (
            <span aria-hidden className="absolute top-1 right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[0.6875rem] leading-none font-bold text-on-primary">
              {ids.length}
            </span>
          )}
        </Link>
        {phone && (
          <a href={whatsappHref(normalizePhone(phone) ?? phone)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${phone}`} className="mx-2 hidden items-center gap-2 font-semibold whitespace-nowrap hover:text-accent 2xl:inline-flex">
            <MessageCircle size={17} aria-hidden />
            {formatPhone(phone)}
          </a>
        )}
        {name && (
          <Link
            href="/account"
            aria-label={`${t.nav.account}: ${name}`}
            title={name}
            className="grid size-11 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-fg"
          >
            <UserRound size={20} aria-hidden />
          </Link>
        )}
        <AccountButton className="ml-1 hidden min-h-11! whitespace-nowrap sm:inline-flex" />
        <button
          type="button"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? t.ui.close : t.ui.menu}
          onClick={() => setOpen(!open)}
          className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-raised xl:hidden"
        >
          {open ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
        </button>
      </div>
      {open && (
        <div id="mobile-menu" className="wrap absolute inset-x-0 top-full border-b border-line bg-bg pt-2 pb-6 xl:hidden">
          <nav aria-label={t.ui.sections} className="flex flex-col">
            <Nav itemClass="border-b border-line py-3.5 text-lg font-medium aria-[current=page]:text-accent" />
          </nav>
          <Switches className="mt-4 -ml-2.5 flex md:hidden" />
          {phone && (
            <a href={whatsappHref(normalizePhone(phone) ?? phone)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${phone}`} className="mt-4 flex min-h-11 w-fit items-center gap-2 font-semibold">
              <MessageCircle size={18} aria-hidden />
              {formatPhone(phone)}
            </a>
          )}
          <AccountButton className="mt-4 w-full sm:hidden" />
        </div>
      )}
    </header>
  );
}
