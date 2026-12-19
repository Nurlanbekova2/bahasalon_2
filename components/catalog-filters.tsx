"use client";

import { ChevronDown } from "lucide-react";
import { brandsOf, cityName, type Condition, type Filters, finalPrice, STATUS_FILTERS, statusFilterOf } from "@/lib/catalog";
import type { BranchDto, CarCard } from "@/lib/types";
import { Select } from "./fields";
import { usePreferences } from "./preferences";
import { NumberInput, PriceInputs, PriceSlider } from "./price-range";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details open className="group border-t border-line py-2">
      <summary className="flex min-h-11 list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown size={18} aria-hidden className="shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="pt-1 pb-3">{children}</div>
    </details>
  );
}

function Checks<T extends string>({ options, selected, onChange }: {
  options: readonly { value: T; label: string; count: number }[];
  selected: T[];
  onChange: (selected: T[]) => void;
}) {
  return options.map(({ value, label, count }) => (
    <label key={value} className="flex min-h-10 cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        checked={selected.includes(value)}
        onChange={(event) => onChange(event.target.checked ? [...selected, value] : selected.filter((item) => item !== value))}
        className="size-4.5 shrink-0 accent-primary"
      />
      <span className="min-w-0 flex-1">{label}</span>
      <span className="text-sm text-muted tabular-nums">{count}</span>
    </label>
  ));
}

export function CatalogFilters({ cars, branches, filters, onChange }: {
  cars: CarCard[];
  branches: BranchDto[];
  filters: Filters;
  onChange: (filters: Filters) => void;
}) {
  const { t } = usePreferences();
  const patch = (part: Partial<Filters>) => onChange({ ...filters, ...part });
  const countOf = (test: (car: CarCard) => boolean) => cars.filter(test).length;
  const cities = [...new Set([...branches.map((branch) => branch.city), ...cars.map((car) => car.city)])];
  const engines = [...new Set(cars.map((car) => car.engine))];
  const brands = brandsOf(cars);
  const models = [
    ...new Set(cars.filter((car) => !filters.brand.length || filters.brand.includes(car.brand)).map((car) => car.model)),
  ].sort();
  const max = Math.max(10_000, Math.ceil(Math.max(0, ...cars.map(finalPrice)) / 5_000) * 5_000);

  return (
    <div>
      <div className="pb-4">
        <Select label={t.filter.city} value={filters.city} onChange={(event) => patch({ city: event.target.value })}>
          <option value="">{t.filter.anyCity}</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {cityName(city, t)}
            </option>
          ))}
        </Select>
      </div>
      <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 border-t border-line font-semibold">
        {t.filter.special}
        <span className="relative inline-flex h-6 w-11 shrink-0">
          <input
            type="checkbox"
            role="switch"
            checked={filters.hot}
            onChange={(event) => patch({ hot: event.target.checked })}
            className="peer size-full cursor-pointer appearance-none rounded-full bg-line transition-colors checked:bg-primary"
          />
          <span aria-hidden className="pointer-events-none absolute top-1 left-1 size-4 rounded-full bg-white transition-transform peer-checked:translate-x-5" />
        </span>
      </label>
      <Group title={t.filter.brand}>
        <Checks
          options={brands.map(({ brand, count }) => ({ value: brand, label: brand, count }))}
          selected={filters.brand}
          onChange={(brand) => patch({ brand, model: "" })}
        />
        <div className="mt-2">
          <Select label={t.filter.model} value={filters.model} onChange={(event) => patch({ model: event.target.value })}>
            <option value="">{t.filter.anyModel}</option>
            {models.map((model) => (
              <option key={model}>{model}</option>
            ))}
          </Select>
        </div>
      </Group>
      <Group title={t.filter.status}>
        <Checks
          options={STATUS_FILTERS.map((value) => ({
            value,
            label: t.status[value],
            count: countOf((car) => statusFilterOf(car) === value),
          }))}
          selected={filters.status}
          onChange={(status) => patch({ status })}
        />
      </Group>
      <Group title={t.filter.price}>
        <PriceInputs priceFrom={filters.priceFrom} priceTo={filters.priceTo} onChange={patch} />
        <div className="mt-3">
          <PriceSlider priceFrom={filters.priceFrom} priceTo={filters.priceTo} max={max} onChange={patch} />
        </div>
      </Group>
      <Group title={t.filter.engine}>
        <Checks
          options={engines.map((value) => ({ value, label: t.engine[value], count: countOf((car) => car.engine === value) }))}
          selected={filters.engine}
          onChange={(engine) => patch({ engine })}
        />
      </Group>
      <Group title={t.filter.year}>
        <div className="flex items-center gap-2">
          <NumberInput label={`${t.filter.year} ${t.filter.from}`} placeholder={t.filter.from} value={filters.yearFrom} onCommit={(yearFrom) => patch({ yearFrom })} />
          <span aria-hidden className="text-muted">–</span>
          <NumberInput label={`${t.filter.year} ${t.filter.to}`} placeholder={t.filter.to} value={filters.yearTo} onCommit={(yearTo) => patch({ yearTo })} />
        </div>
      </Group>
      <Group title={t.filter.condition}>
        {(["new", "used"] satisfies Condition[]).map((value) => (
          <label key={value} className="flex min-h-10 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={filters.condition === value}
              onChange={(event) => patch({ condition: event.target.checked ? value : "" })}
              className="size-4.5 shrink-0 accent-primary"
            />
            {value === "new" ? t.filter.isNew : t.filter.used}
          </label>
        ))}
      </Group>
    </div>
  );
}
