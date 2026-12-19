"use client";

import { useId } from "react";
import { monthlyPayment } from "@/lib/format";
import { usePreferences } from "./preferences";
import { Segmented } from "./segmented";

export type Plan = { kind: "classic" | "islamic"; down: number; term: number; rate: number };

const LIMITS = { down: [10, 70, 5], term: [6, 60, 1], rate: [5, 40, 1] } as const;
const DEFAULT_PLAN: Plan = { kind: "classic", down: 30, term: 36, rate: 20 };

/** Условия расчёта из адреса: страница автомобиля передаёт их на страницу кредита. */
export function parsePlan(params?: URLSearchParams): Plan {
  const read = (key: "down" | "term" | "rate") => {
    const value = Number(params?.get(key));
    const [min, max, step] = LIMITS[key];
    return value >= min && value <= max && value % step === 0 ? value : DEFAULT_PLAN[key];
  };
  return { kind: params?.get("kind") === "islamic" ? "islamic" : "classic", down: read("down"), term: read("term"), rate: read("rate") };
}

export const creditHref = (carId: string, plan: Plan) =>
  `/credit?${new URLSearchParams({ car: carId, kind: plan.kind, down: `${plan.down}`, term: `${plan.term}`, rate: `${plan.rate}` })}`;

function calculate(price: number, { kind, down, term, rate }: Plan) {
  const downUsd = (price * down) / 100;
  const principal = price - downUsd;
  const monthly = monthlyPayment(principal, kind === "classic" ? rate : 0, term);
  return { downUsd, principal, monthly, over: monthly * term - principal };
}

/** Заметку читает менеджер, поэтому она всегда на русском. */
export function describePlan(price: number, plan: Plan): string {
  const { downUsd, monthly } = calculate(price, plan);
  return [
    plan.kind === "classic" ? `Кредит, ставка в расчёте ${plan.rate}%` : "Исламская рассрочка",
    `стоимость $${Math.round(price)}`,
    `взнос ${plan.down}% ($${Math.round(downUsd)})`,
    `срок ${plan.term} мес.`,
    `платёж $${Math.round(monthly)}`,
  ].join(", ");
}

export function Slider({ label, value, text, limits: [min, max, step], onChange }: {
  label: string;
  value: number;
  text: string;
  limits: readonly [number, number, number];
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-muted">
          {label}
        </label>
        <output htmlFor={id} className="text-lg font-semibold tabular-nums">
          {text}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
        className="range mt-2"
      />
    </div>
  );
}

export function Calculator({ price, plan, onPlan, header, footer }: {
  price: number;
  plan: Plan;
  onPlan: (plan: Plan) => void;
  header?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { t, money } = usePreferences();
  const { downUsd, principal, monthly, over } = calculate(price, plan);
  const classic = plan.kind === "classic";
  const summary: [string, number][] = [
    [t.calc.price, price],
    [t.calc.down, downUsd],
    [t.calc.financed, principal],
    ...(classic ? ([[t.calc.over, over]] as [string, number][]) : []),
  ];
  return (
    <div className="grid overflow-hidden rounded-xl bg-card lg:grid-cols-[1.5fr_1fr]">
      <div className="grid min-w-0 content-start gap-7 p-5 sm:p-8">
        <Segmented
          label={t.calc.kind}
          value={plan.kind}
          onChange={(kind) => onPlan({ ...plan, kind })}
          className="w-full sm:w-fit"
          options={[
            { value: "classic", label: t.calc.classic },
            { value: "islamic", label: t.calc.islamic },
          ]}
        />
        {header}
        <Slider
          label={t.calc.down}
          value={plan.down}
          text={`${plan.down}%, ${money(downUsd)}`}
          limits={LIMITS.down}
          onChange={(down) => onPlan({ ...plan, down })}
        />
        <Slider
          label={t.calc.term}
          value={plan.term}
          text={`${plan.term} ${t.calc.months}`}
          limits={LIMITS.term}
          onChange={(term) => onPlan({ ...plan, term })}
        />
        {classic ? (
          <div>
            <Slider label={t.calc.rate} value={plan.rate} text={`${plan.rate}%`} limits={LIMITS.rate} onChange={(rate) => onPlan({ ...plan, rate })} />
            <p className="mt-1 text-sm text-muted">{t.calc.rateHint}</p>
          </div>
        ) : (
          <p className="text-muted">{t.calc.islamicHint}</p>
        )}
      </div>
      <div className="flex min-w-0 flex-col border-t border-line bg-raised p-5 sm:p-8 lg:border-t-0 lg:border-l">
        <p className="text-muted">{t.calc.monthly}</p>
        <p aria-live="polite" className="mt-1 font-display text-4xl leading-tight font-bold tabular-nums">
          {money(monthly)}
        </p>
        <dl className="mt-8 grid gap-3">
          {summary.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 border-b border-line pb-3">
              <dt className="text-muted">{label}</dt>
              <dd className="font-semibold tabular-nums">{money(value)}</dd>
            </div>
          ))}
        </dl>
        {footer && <div className="mt-auto pt-8">{footer}</div>}
      </div>
    </div>
  );
}
