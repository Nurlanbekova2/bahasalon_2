"use client";

import Link from "next/link";
import { PHOTO_CREDITS } from "@/lib/demo-cars";
import { formatNumber } from "@/lib/format";
import { Logo } from "./header";
import { useAccountName, usePreferences } from "./preferences";

const MODEL_CREDIT = {
  title: "Toyota Land Cruiser J200 2017 (3D)",
  author: "David_Holiday",
  license: "CC BY 4.0",
  url: "https://sketchfab.com/3d-models/toyota-land-cruiser-j200-2017-374e85a6e18743429f6d9c0e7bbffb3c",
};

/** showSamples: в каталоге примеры, нужны авторы их фото. Автора 3D-модели указываем всегда. */
export function Footer({ showSamples }: { showSamples: boolean }) {
  const { t, lang, rate } = usePreferences();
  const name = useAccountName();
  const credits = showSamples ? [MODEL_CREDIT, ...PHOTO_CREDITS] : [MODEL_CREDIT];
  const links = [
    ["/catalog", t.nav.catalog],
    ["/credit", t.nav.credit],
    ["/trade-in", t.nav.tradeIn],
    ["/branches", t.nav.branches],
    ["/about", t.nav.about],
    name ? ["/sell", t.nav.sell] : ["/account", t.nav.login],
  ];
  return (
    <footer className="mt-auto border-t border-line">
      <div className="wrap grid gap-x-12 gap-y-8 py-10 md:grid-cols-[1.2fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-3 text-muted">{t.footer.about}</p>
        </div>
        <nav aria-label={t.ui.sections} className="grid grid-cols-2 content-start gap-x-6">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="py-1.5 text-muted hover:text-fg">
              {label}
            </Link>
          ))}
        </nav>
        <div className="text-sm text-muted">
          {rate && (
            <p className="text-base tabular-nums">
              {rate.source === "salon" ? t.footer.rateSalon : t.footer.rateNbkr}: 1 USD = {formatNumber(rate.value, lang, 2)} KGS
            </p>
          )}
          <details className="mt-3">
            <summary className="py-1 hover:text-fg">{t.footer.credits}</summary>
            <ul className="mt-2 grid gap-1.5">
              {credits.map((credit) => (
                <li key={credit.url}>
                  <a href={credit.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-fg">
                    {credit.title}
                  </a>
                  , {credit.author}, {credit.license}
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </footer>
  );
}
