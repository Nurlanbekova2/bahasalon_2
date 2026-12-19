"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { carName, finalPrice } from "@/lib/catalog";
import type { BranchDto, CarCard } from "@/lib/types";
import { Calculator, describePlan, parsePlan, Slider } from "./calculator";
import { Select } from "./fields";
import { LeadForm } from "./lead-form";
import { usePageTitle, usePreferences } from "./preferences";

type Props = { cars: CarCard[]; branches: BranchDto[] };

export function Credit(props: Props) {
  return <CreditView {...props} params={useSearchParams()} />;
}

export function CreditView({ cars, branches, params }: Props & { params?: URLSearchParams }) {
  const { t, money } = usePreferences();
  const [carId, setCarId] = useState(() => cars.find((car) => car.id === params?.get("car"))?.id ?? cars[0]?.id ?? "");
  const [customPrice, setCustomPrice] = useState(30_000);
  const [plan, setPlan] = useState(() => parsePlan(params));
  usePageTitle("credit");

  const car = cars.find((item) => item.id === carId);
  const price = car ? finalPrice(car) : customPrice;
  const context = [car && carName(car), describePlan(price, plan)].filter(Boolean).join(": ");

  return (
    <div className="wrap py-10 lg:py-14">
      <h1 className="heading">{t.credit.title}</h1>
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{t.credit.lead}</p>
      <div className="mt-8">
        <Calculator
          price={price}
          plan={plan}
          onPlan={setPlan}
          header={
            <>
              <Select label={t.calc.car} value={carId} onChange={(event) => setCarId(event.target.value)}>
                {cars.map((item) => (
                  <option key={item.id} value={item.id}>
                    {carName(item)}, {money(finalPrice(item))}
                  </option>
                ))}
                <option value="">{t.calc.custom}</option>
              </Select>
              {!car && (
                <Slider label={t.calc.price} value={customPrice} text={money(customPrice)} limits={[5_000, 150_000, 1_000]} onChange={setCustomPrice} />
              )}
            </>
          }
        />
      </div>

      <div className="mt-16 grid items-start gap-x-16 gap-y-12 lg:mt-20 lg:grid-cols-2">
        <section aria-labelledby="terms-title">
          <h2 id="terms-title" className="font-display text-2xl leading-tight font-bold">
            {t.credit.termsTitle}
          </h2>
          <dl className="mt-6">
            {t.credit.terms.map((term) => (
              <div key={term.label} className="grid gap-x-6 gap-y-1 border-t border-line py-4 sm:grid-cols-[11rem_1fr]">
                <dt className="font-semibold">{term.label}</dt>
                <dd className="text-muted">{term.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-labelledby="form-title" className="rounded-xl bg-card p-5 sm:p-8">
          <h2 id="form-title" className="font-display text-2xl leading-tight font-bold">
            {t.credit.formTitle}
          </h2>
          <p className="mt-3 mb-6 text-muted">{t.credit.formText}</p>
          <LeadForm type="CREDIT_APPLY" branches={branches} city={car?.city} carId={car?.id} context={context} key={car?.city} />
        </section>
      </div>
    </div>
  );
}
