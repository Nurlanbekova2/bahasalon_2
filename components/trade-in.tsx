"use client";

import { useState } from "react";
import { carName } from "@/lib/catalog";
import type { BranchDto, CarCard } from "@/lib/types";
import { Field, Select } from "./fields";
import { LeadForm } from "./lead-form";
import { usePageTitle, usePreferences } from "./preferences";

export function TradeIn({ cars, branches }: { cars: CarCard[]; branches: BranchDto[] }) {
  const { t } = usePreferences();
  const [targetId, setTargetId] = useState("");
  usePageTitle("tradeIn");
  // В зачёт берёт только салон, поэтому машин частных продавцов здесь нет.
  const stock = cars.filter((car) => car.source === "dealer");
  const target = stock.find((car) => car.id === targetId);
  const fields = [
    { name: "brand", label: t.tradeIn.brand, placeholder: "Toyota" },
    { name: "model", label: t.tradeIn.model, placeholder: "Camry" },
    { name: "year", label: t.tradeIn.year, placeholder: "2018", numeric: true },
    { name: "mileage", label: t.tradeIn.mileage, placeholder: "95000", numeric: true },
  ];

  return (
    <div className="wrap grid items-start gap-x-16 gap-y-10 py-10 lg:grid-cols-[1fr_1.15fr] lg:py-14">
      <div>
        <h1 className="heading">{t.tradeIn.title}</h1>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">{t.tradeIn.lead}</p>
        <h2 className="mt-10 text-xl font-semibold">{t.tradeIn.stepsTitle}</h2>
        <ol className="mt-4">
          {t.tradeIn.steps.map((step, index) => (
            <li key={step} className="flex items-baseline gap-5 border-t border-line py-4">
              <span aria-hidden className="w-6 shrink-0 font-display text-2xl leading-tight font-bold text-accent">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>
      <section aria-labelledby="form-title" className="rounded-xl bg-card p-5 sm:p-8">
        <h2 id="form-title" className="mb-6 font-display text-2xl leading-tight font-bold">
          {t.tradeIn.formTitle}
        </h2>
        <LeadForm
          type="TRADE_IN"
          branches={branches}
          carId={target?.id}
          context={target ? `Меняет на: ${carName(target)}` : ""}
          submitLabel={t.tradeIn.submit}
        >
          {(error) => (
            <>
              {fields.map(({ name, label, placeholder, numeric }) => (
                <Field key={name} label={label}>
                  {(props) => (
                    <input
                      {...props}
                      aria-invalid={Boolean(error)}
                      data-car
                      name={name}
                      placeholder={placeholder}
                      inputMode={numeric ? "numeric" : undefined}
                      maxLength={numeric ? 10 : 60}
                      required
                      className="field"
                    />
                  )}
                </Field>
              ))}
              {error && (
                <p role="alert" className="-mt-2 text-sm text-danger sm:col-span-2">
                  {error}
                </p>
              )}
              <Field label="VIN" optional>
                {(props) => <input {...props} name="vin" maxLength={17} autoCapitalize="characters" className="field" />}
              </Field>
              <Select label={t.tradeIn.target} value={targetId} onChange={(event) => setTargetId(event.target.value)}>
                <option value="">{t.tradeIn.undecided}</option>
                {stock.map((car) => (
                  <option key={car.id} value={car.id}>
                    {carName(car)}
                  </option>
                ))}
              </Select>
            </>
          )}
        </LeadForm>
      </section>
    </div>
  );
}
