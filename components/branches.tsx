"use client";

import { Building2, MapPin, MessageCircle } from "lucide-react";
import Link from "next/link";
import { fill } from "@/app/i18n";
import { catalogHref, cityName, NO_FILTERS } from "@/lib/catalog";
import { formatPhone, normalizePhone, whatsappHref } from "@/lib/format";
import type { BranchDto, CarCard } from "@/lib/types";
import { EmptyState } from "./empty-state";
import { Plate } from "./plate";
import { usePageTitle, usePreferences } from "./preferences";
import { TwoGisMap, twoGisLink } from "./two-gis-map";

/** Коды регионов на номерных знаках Кыргызстана. */
const REGION: Record<string, string> = { Бишкек: "01", Ош: "02", "Джалал-Абад": "04" };

export function Branches({ branches, cars }: { branches: BranchDto[]; cars: CarCard[] }) {
  const { t, lang } = usePreferences();
  usePageTitle("branches");
  return (
    <div className="wrap py-10 lg:py-14">
      <h1 className="heading">{t.branches.title}</h1>
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{t.branches.lead}</p>
      {branches.length === 0 && (
        <EmptyState className="mt-10" icon={Building2} title={t.branches.empty} text={t.branches.emptyHint} actions={
          <>
            <Link href="/catalog" className="btn btn-primary">{t.nav.catalog}</Link>
            <Link href="/trade-in" className="btn btn-ghost">{t.nav.tradeIn}</Link>
          </>
        } />
      )}
      <ul className="mt-10 grid gap-5 empty:hidden">
        {branches.map((branch) => {
          const city = cityName(branch.city, t);
          const link = twoGisLink(branch.location, `${branch.city}, ${branch.address.ru}`, branch.twoGisUrl);
          const stock = cars.filter((car) => car.city === branch.city).length;
          return (
            <li key={branch.id} className="grid overflow-hidden rounded-xl bg-card lg:grid-cols-[1fr_1.4fr]">
              <div className="flex flex-col items-start p-5 sm:p-8">
                <Plate region={REGION[branch.city]} className="text-5xl" />
                <h2 className="mt-6 font-display text-2xl leading-tight font-bold">{branch.name[lang]}</h2>
                <p className="mt-3 text-muted">
                  {city}, {branch.address[lang]}
                </p>
                {stock > 0 && (
                  <Link
                    href={catalogHref({ ...NO_FILTERS, city: branch.city })}
                    className="mt-3 rounded py-1 underline decoration-line underline-offset-4 hover:decoration-fg"
                  >
                    {fill(t.branches.stock, { count: stock })}
                  </Link>
                )}
                <div className="mt-auto flex flex-wrap gap-3 pt-6">
                  <a href={whatsappHref(normalizePhone(branch.phone) ?? branch.phone)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${branch.phone}`} className="btn btn-primary">
                    <MessageCircle size={18} aria-hidden />
                    {formatPhone(branch.phone)}
                  </a>
                  <a href={link} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                    <MapPin size={18} aria-hidden />
                    {t.branches.map}
                  </a>
                </div>
              </div>
              {branch.location ? (
                <TwoGisMap
                  point={branch.location}
                  label={fill(t.branches.mapTitle, { city })}
                  zoomIn={t.branches.zoomIn}
                  zoomOut={t.branches.zoomOut}
                  className="h-72 lg:h-full lg:min-h-80"
                />
              ) : (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-56 flex-col items-center justify-center gap-3 bg-raised p-6 text-center text-muted transition-colors hover:text-fg"
                >
                  <MapPin size={32} strokeWidth={1.5} aria-hidden />
                  {t.branches.noPoint}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
