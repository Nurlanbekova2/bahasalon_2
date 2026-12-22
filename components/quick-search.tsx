"use client";

import { ArrowLeftRight, CalendarCheck, CarFront, Gauge, HandCoins, MapPin, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fill } from "@/app/i18n";
import { brandsOf, catalogHref, cityName, type Condition, matches, NO_FILTERS } from "@/lib/catalog";
import type { CarCard } from "@/lib/types";
import { Select } from "./fields";
import { usePreferences } from "./preferences";
import { NumberInput, PriceInputs } from "./price-range";

const FACT_ICONS = [HandCoins, ArrowLeftRight, CalendarCheck];

/** cities: города филиалов из базы, без филиалов этот факт не показываем. */
export function QuickSearch({ cars, cities }: { cars: CarCard[]; cities: string[] }) {
  const { t, lang } = usePreferences();
  const plural = new Intl.PluralRules(lang === "kg" ? "ky" : lang).select(cities.length) as keyof typeof t.home.cityCount;
  const facts = [
    ...(cities.length > 0
      ? [{ icon: MapPin, title: fill(t.home.cityCount[plural] ?? t.home.cityCount.other, { count: cities.length }), text: cities.map((city) => cityName(city, t)).join(", ") }]
      : []),
    ...t.home.facts.map((fact, index) => ({ ...fact, icon: FACT_ICONS[index] })),
  ];
  const [filters, setFilters] = useState(NO_FILTERS);
  const patch = (part: Partial<typeof filters>) => setFilters({ ...filters, ...part });
  const count = cars.filter((car) => matches(car, filters)).length;
  const [brand = ""] = filters.brand;
  const models = [...new Set(cars.filter((car) => !brand || car.brand === brand).map((car) => car.model))].sort();
  const tabs: { value: Condition; label: string; icon: typeof CarFront }[] = [
    { value: "", label: t.filter.all, icon: CarFront },
    { value: "new", label: t.filter.isNew, icon: Sparkles },
    { value: "used", label: t.filter.used, icon: Gauge },
  ];

  return (
    <section aria-label={t.home.search} className="rounded-xl border border-line bg-card/95">
      {cars.length > 0 && (
        <>
          <div role="group" aria-label={t.filter.condition} className="flex gap-2 overflow-x-auto border-b border-line p-3 sm:px-5 sm:py-4">
            {tabs.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filters.condition === value}
                onClick={() => patch({ condition: value })}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-transparent px-4 font-semibold whitespace-nowrap text-muted transition-colors hover:text-fg aria-pressed:border-primary aria-pressed:bg-primary/30 aria-pressed:text-fg"
              >
                <Icon size={18} aria-hidden />
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 items-end gap-x-3 gap-y-4 p-4 sm:p-5 lg:grid-cols-[1fr_1fr_1.1fr_1.5fr_auto]">
            <Select label={t.filter.brand} value={brand} onChange={(e) => patch({ brand: e.target.value ? [e.target.value] : [], model: "" })}>
              <option value="">{t.filter.anyBrand}</option>
              {brandsOf(cars).map((item) => (
                <option key={item.brand}>{item.brand}</option>
              ))}
            </Select>
            <Select label={t.filter.model} value={filters.model} onChange={(e) => patch({ model: e.target.value })}>
              <option value="">{t.filter.anyModel}</option>
              {models.map((model) => (
                <option key={model}>{model}</option>
              ))}
            </Select>
            <div role="group" aria-label={t.filter.year} className="col-span-2 sm:col-span-1">
              <p aria-hidden className="mb-1.5 text-sm text-muted">
                {t.filter.year}
              </p>
              <div className="flex items-center gap-2">
                <NumberInput label={`${t.filter.year} ${t.filter.from}`} placeholder={t.filter.from} value={filters.yearFrom} onCommit={(yearFrom) => patch({ yearFrom })} />
                <span aria-hidden className="text-muted">–</span>
                <NumberInput label={`${t.filter.year} ${t.filter.to}`} placeholder={t.filter.to} value={filters.yearTo} onCommit={(yearTo) => patch({ yearTo })} />
              </div>
            </div>
            <div role="group" aria-label={t.filter.price} className="col-span-2 sm:col-span-1">
              <p aria-hidden className="mb-1.5 text-sm text-muted">
                {t.filter.price}
              </p>
              <PriceInputs priceFrom={filters.priceFrom} priceTo={filters.priceTo} onChange={patch} />
            </div>
            {count > 0 ? (
              <Link href={catalogHref(filters)} className="btn btn-primary col-span-2 lg:col-span-1">
                <Search size={18} aria-hidden />
                {t.filter.show} ({count})
              </Link>
            ) : (
              <p role="status" className="btn col-span-2 border border-line text-muted lg:col-span-1">
                {t.filter.nothing}
              </p>
            )}
          </div>
        </>
      )}
      <ul className={`grid grid-cols-2 gap-x-4 gap-y-5 border-t border-line p-4 sm:p-5 ${facts.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {facts.map(({ icon: Icon, ...fact }) => {
          return (
            <li key={fact.title} className="flex items-center gap-3">
              <Icon size={28} strokeWidth={1.5} aria-hidden className="shrink-0 text-accent" />
              <div className="min-w-0">
                <p className="leading-tight font-semibold">{fact.title}</p>
                <p className="mt-0.5 text-sm leading-snug text-muted">{fact.text}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
