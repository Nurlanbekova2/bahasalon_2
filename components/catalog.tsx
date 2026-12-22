"use client";

import { Heart, RotateCcw, SearchX, SlidersHorizontal } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { fill } from "@/app/i18n";
import { brandsOf, catalogHref, type Filters, isFiltered, matches, NO_FILTERS, parseFilters, parseSort, type Sort, sortCars } from "@/lib/catalog";
import type { BranchDto, CarList } from "@/lib/types";
import { CarCard } from "./car-card";
import { CatalogFilters } from "./catalog-filters";
import { useFavorites, usePageTitle, usePreferences } from "./preferences";

const PAGE = 12;
const SORTS = [
  { value: "", label: "default" },
  { value: "price", label: "price" },
  { value: "-price", label: "-price" },
] as const;
type Props = { list: CarList; branches: BranchDto[] };

/**
 * Фильтры читаются из адреса. Адрес обновляется с небольшой задержкой, поэтому выбранное
 * показываем сразу из query. Пока адрес неизвестен, страница показывает весь каталог.
 */
export function Catalog(props: Props) {
  const url = useSearchParams().toString();
  const [view, setView] = useState({ url, query: url });
  if (view.url !== url) setView({ url, query: url });
  const params = new URLSearchParams(view.query);
  return (
    <CatalogView
      {...props}
      filters={parseFilters(params)}
      sort={parseSort(params)}
      savedOnly={params.get("saved") === "1"}
      onHref={(href) => {
        setView({ url, query: href.split("?")[1] ?? "" });
        // Меняем только адрес: данные уже загружены, запрос к серверу не нужен.
        window.history.replaceState(null, "", href);
      }}
    />
  );
}

export function CatalogView({ list, branches, filters = NO_FILTERS, sort = "", savedOnly = false, onHref }: Props & {
  filters?: Filters;
  sort?: Sort;
  savedOnly?: boolean;
  onHref?: (href: string) => void;
}) {
  const { t } = usePreferences();
  const { ids } = useFavorites();
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState(false);
  usePageTitle("catalog");

  const cars = savedOnly ? list.cars.filter((car) => ids.includes(car.id)) : list.cars;
  const shown = sortCars(cars.filter((car) => matches(car, filters)), sort);
  const filtered = isFiltered(filters);
  const apply = (next: Filters, nextSort = sort) => {
    onHref?.(catalogHref(next, { saved: savedOnly, sort: nextSort }));
    setLimit(PAGE);
  };
  const reset = (
    <button type="button" onClick={() => apply(NO_FILTERS)} className="btn btn-ghost">
      <RotateCcw size={18} aria-hidden />
      {t.filter.reset}
    </button>
  );
  const nothingSaved = savedOnly && cars.length === 0;
  const [emptyTitle, emptyHint] = nothingSaved
    ? [t.catalog.savedEmpty, t.catalog.savedHint]
    : list.failed
      ? [t.catalog.error, t.catalog.errorHint]
      : filtered
        ? [t.catalog.empty, t.catalog.emptyHint]
        : [t.home.empty, null];
  const EmptyIcon = nothingSaved ? Heart : SearchX;

  const empty = (
    <div role="status" className="flex flex-col items-center rounded-xl bg-card px-6 py-16 text-center">
      <EmptyIcon size={36} strokeWidth={1.5} aria-hidden className="text-muted" />
      <h2 className="mt-4 text-xl font-semibold">{emptyTitle}</h2>
      {emptyHint && <p className="mt-2 max-w-md text-muted">{emptyHint}</p>}
      {filtered && !nothingSaved && <div className="mt-6">{reset}</div>}
    </div>
  );
  const brands = brandsOf(cars);
  const toggleBrand = (brand: string) =>
    apply({ ...filters, model: "", brand: filters.brand.includes(brand) ? filters.brand.filter((item) => item !== brand) : [...filters.brand, brand] });

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h1 className="heading">{savedOnly ? t.catalog.savedTitle : t.catalog.title}</h1>
        {savedOnly && (
          <Link href="/catalog" className="btn btn-ghost">
            {t.catalog.showAll}
          </Link>
        )}
      </div>

      {!savedOnly && brands.length > 1 && (
        <ul className="mt-8 flex gap-3 overflow-x-auto pb-2">
          {brands.map(({ brand, count, image }) => (
            <li key={brand} className="shrink-0">
              <button
                type="button"
                aria-pressed={filters.brand.includes(brand)}
                onClick={() => toggleBrand(brand)}
                className="group w-36 text-left"
              >
                <span className="relative block aspect-[16/10] overflow-hidden rounded-lg border border-line bg-card transition-colors group-hover:border-muted group-aria-pressed:border-2 group-aria-pressed:border-primary">
                  {image && <Image src={image} alt="" fill unoptimized={!image.startsWith("/cars/")} sizes="144px" className="object-cover" />}
                </span>
                <span className="mt-2 block font-semibold uppercase group-aria-pressed:text-accent">{brand}</span>
                <span className="block text-sm text-muted">{fill(t.catalog.onSale, { count })}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {nothingSaved ? (
        <div className="mt-8">{empty}</div>
      ) : (
        <div className="mt-8 grid items-start gap-x-7 gap-y-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <aside aria-label={t.filter.open}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls="catalog-filters"
              onClick={() => setOpen(!open)}
              className="btn btn-ghost w-full lg:hidden"
            >
              <SlidersHorizontal size={18} aria-hidden />
              {t.filter.open}
            </button>
            <div id="catalog-filters" className={`mt-3 rounded-xl border border-line bg-card p-4 lg:mt-0 lg:block lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 ${open ? "" : "hidden"}`}>
              <CatalogFilters cars={cars} branches={branches} filters={filters} onChange={(next) => apply(next)} />
              <button type="button" onClick={() => setOpen(false)} className="btn btn-primary mt-3 w-full lg:hidden">
                {t.filter.show} ({shown.length})
              </button>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <p role="status" className="text-muted tabular-nums">
                {fill(t.catalog.found, { count: shown.length })}
              </p>
              {filtered && shown.length > 0 && reset}
              <div role="group" aria-label={t.catalog.sort} className="flex flex-wrap items-center gap-x-1 text-sm">
                {SORTS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={sort === value}
                    onClick={() => apply(filters, value)}
                    className="min-h-11 rounded-md px-2 text-muted hover:text-fg aria-pressed:text-fg aria-pressed:underline aria-pressed:decoration-primary aria-pressed:decoration-2 aria-pressed:underline-offset-6"
                  >
                    {t.catalog.sorts[label]}
                  </button>
                ))}
              </div>
            </div>
            {shown.length > 0 ? (
              <>
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-3">
                  {shown.slice(0, limit).map((car) => (
                    <CarCard key={car.id} car={car} />
                  ))}
                </div>
                {shown.length > limit && (
                  <button type="button" onClick={() => setLimit(limit + PAGE)} className="btn btn-ghost mx-auto mt-8 flex">
                    {t.catalog.more}
                  </button>
                )}
              </>
            ) : (
              <div className="mt-4">{empty}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
