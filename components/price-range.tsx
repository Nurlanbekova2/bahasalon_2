"use client";

import { useState } from "react";
import { formatNumber } from "@/lib/format";
import { usePreferences } from "./preferences";

/** Переводит поле в выбранную валюту; в фильтре и в адресе цена всегда в долларах. */
function usePriceUnit() {
  const { currency, rate } = usePreferences();
  const som = currency === "KGS" && rate ? rate.value : 0;
  return {
    sign: som ? "KGS" : "$",
    show: (usd: number) => (som ? Math.round((usd * som) / 1000) * 1000 : usd),
    toUsd: (value: number) => (som ? Math.round(value / som) : value),
  };
}

/** Применяет число по Enter или при выходе из поля, чтобы список не прыгал на каждой цифре. */
export function NumberInput({ label, placeholder, value, format = String, onCommit }: {
  label: string;
  placeholder: string;
  value: number;
  format?: (value: number) => string;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const next = Number(draft.replace(/\D/g, "").slice(0, 9));
    setDraft(null);
    if (next !== value) onCommit(next);
  };
  return (
    <input
      aria-label={label}
      inputMode="numeric"
      placeholder={placeholder}
      value={draft ?? (value ? format(value) : "")}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => event.key === "Enter" && commit()}
      className="field min-w-0"
    />
  );
}

type Range = { priceFrom: number; priceTo: number };

export function PriceInputs({ priceFrom, priceTo, onChange }: Range & { onChange: (range: Range) => void }) {
  const { t, lang } = usePreferences();
  const unit = usePriceUnit();
  const input = (key: keyof Range, word: string, value: number) => (
    <NumberInput
      label={`${t.filter.price} ${word}, ${unit.sign}`}
      placeholder={`${word}, ${unit.sign}`}
      value={value && unit.show(value)}
      format={(amount) => formatNumber(amount, lang)}
      onCommit={(amount) => onChange({ priceFrom, priceTo, [key]: unit.toUsd(amount) })}
    />
  );
  return (
    <div className="flex items-center gap-2">
      {input("priceFrom", t.filter.from, priceFrom)}
      <span aria-hidden className="text-muted">–</span>
      {input("priceTo", t.filter.to, priceTo)}
    </div>
  );
}

const STEP = 1_000;

/** Ползунок «от и до». Пока кружок двигают, меняется только он, список обновляется после отпускания. */
export function PriceSlider({ priceFrom, priceTo, max, onChange }: Range & { max: number; onChange: (range: Range) => void }) {
  const { t, money } = usePreferences();
  const [drag, setDrag] = useState<[number, number] | null>(null);
  const [from, to] = drag ?? [Math.min(priceFrom, max), priceTo ? Math.min(priceTo, max) : max];
  const commit = () => {
    if (!drag) return;
    setDrag(null);
    onChange({ priceFrom: from, priceTo: to >= max ? 0 : to });
  };
  const slider = (label: string, value: number, set: (value: number) => void) => (
    <input
      type="range"
      aria-label={`${t.filter.price} ${label}`}
      aria-valuetext={money(value)}
      min={0}
      max={max}
      step={STEP}
      value={value}
      onChange={(event) => set(Number(event.target.value))}
      onPointerUp={commit}
      onKeyUp={commit}
      onBlur={commit}
      className="range"
    />
  );
  return (
    <div className="range-pair relative h-7">
      <div
        aria-hidden
        className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full"
        style={{
          background: `linear-gradient(to right, var(--line) ${(from / max) * 100}%, var(--primary) ${(from / max) * 100}% ${(to / max) * 100}%, var(--line) ${(to / max) * 100}%)`,
        }}
      />
      {slider(t.filter.from, from, (value) => setDrag([Math.min(value, to - STEP), to]))}
      {slider(t.filter.to, to, (value) => setDrag([from, Math.max(value, from + STEP)]))}
    </div>
  );
}
