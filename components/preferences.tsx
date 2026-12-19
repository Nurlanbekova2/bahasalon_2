"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { dictionaries, type Dict, LANGUAGES, type PageKey } from "@/app/i18n";
import { formatMoney } from "@/lib/format";
import type { Currency, Lang, RateDto, Theme } from "@/lib/types";

const CHANGE = "baha-preference";
/** Запасное хранилище на случай, если localStorage запрещён. */
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    memory.set(key, value);
  }
  window.dispatchEvent(new Event(CHANGE));
}

function usePreference<T extends string>(key: string, allowed: readonly T[]): [T, (value: T) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      const stored = read(key) as T;
      return allowed.includes(stored) ? stored : allowed[0];
    },
    () => allowed[0],
  );
  const set = useCallback((next: T) => write(key, next), [key]);
  return [value, set];
}

// Первое значение в списке действует по умолчанию.
const LANGS = LANGUAGES.map((language) => language.value);
const CURRENCIES = ["USD", "KGS"] as const;
const THEMES = ["dark", "light"] as const;

type Preferences = {
  lang: Lang;
  setLang: (value: Lang) => void;
  currency: Currency;
  setCurrency: (value: Currency) => void;
  theme: Theme;
  setTheme: (value: Theme) => void;
  rate: RateDto;
  t: Dict;
  money: (usd: number) => string;
};

const Context = createContext<Preferences | null>(null);

export function PreferencesProvider({ rate, children }: { rate: RateDto; children: React.ReactNode }) {
  const [lang, setLang] = usePreference<Lang>("lang", LANGS);
  const [storedCurrency, setCurrency] = usePreference<Currency>("currency", CURRENCIES);
  const [theme, setTheme] = usePreference<Theme>("theme", THEMES);
  // Без курса пересчитать цены нельзя, остаёмся в долларах.
  const currency = rate ? storedCurrency : "USD";

  useEffect(() => {
    document.documentElement.lang = LANGUAGES.find((language) => language.value === lang)?.htmlLang ?? "ru";
  }, [lang]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const value = useMemo<Preferences>(
    () => ({
      lang, setLang, currency, setCurrency, theme, setTheme, rate,
      t: dictionaries[lang],
      money: (usd) => formatMoney(usd, currency, rate?.value ?? null, lang, dictionaries[lang]),
    }),
    [lang, setLang, currency, setCurrency, theme, setTheme, rate],
  );
  return <Context value={value}>{children}</Context>;
}

export function usePreferences(): Preferences {
  const value = useContext(Context);
  if (!value) throw new Error("usePreferences вызван вне PreferencesProvider");
  return value;
}

/** Заголовок вкладки. Next вставляет русский позже первой отрисовки, в head или прямо в body. */
export function useTitle(title: string) {
  useEffect(() => {
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    observer.observe(document.body, { childList: true });
    return () => observer.disconnect();
  }, [title]);
}

export function usePageTitle(page: PageKey) {
  const { t } = usePreferences();
  useTitle(t[page].meta.title);
}

/** Сообщает шапке, что пользователь вошёл или вышел. */
export const accountChanged = () => window.dispatchEvent(new Event(CHANGE));

/** Имя вошедшего или "". Читается из cookie в браузере, чтобы страницы оставались статичными. */
export function useAccountName(): string {
  return useSyncExternalStore(
    subscribe,
    () => {
      const value = /(?:^|; )baha_name=([^;]*)/.exec(document.cookie)?.[1] ?? "";
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    },
    () => "",
  );
}

const FAVORITES = "favorites";
const parseIds = (stored: string) => stored.split(",").filter(Boolean);

/** Избранное хранится в браузере: список id через запятую, новые в начале. */
export function useFavorites() {
  const stored = useSyncExternalStore(subscribe, () => read(FAVORITES) ?? "", () => "");
  const ids = useMemo(() => parseIds(stored), [stored]);
  const toggle = useCallback((id: string) => {
    const current = parseIds(read(FAVORITES) ?? "");
    write(FAVORITES, (current.includes(id) ? current.filter((item) => item !== id) : [id, ...current]).join(","));
  }, []);
  return { ids, toggle };
}
