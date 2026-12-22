"use client";

import { ArrowLeft, BellRing, CalendarClock, Info, KeyRound, MessageCircle, Phone, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { fill } from "@/app/i18n";
import { carName, cityName, finalPrice } from "@/lib/catalog";
import { formatPhone, whatsappHref } from "@/lib/format";
import type { BranchDto, CarDetails } from "@/lib/types";
import { Calculator, creditHref, parsePlan } from "./calculator";
import { Delivery, FavoriteButton, SourceBadge, StatusLabel, useCarText } from "./car-bits";
import { Gallery } from "./gallery";
import { LeadForm } from "./lead-form";
import { PaymentButton, useBookingPrice } from "./payment";
import { usePreferences, useTitle } from "./preferences";

type Mode = "reserve" | "notify" | "testDrive";

const noSubscription = () => () => {};
const usePageUrl = (path: string) => useSyncExternalStore(noSubscription, () => `${location.origin}${path}`, () => "");

function RequestDialog({ car, branches, mode, onClose }: { car: CarDetails; branches: BranchDto[]; mode: Mode; onClose: () => void }) {
  const { t } = usePreferences();
  const deposit = useBookingPrice();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Next хранит прошлую страницу скрытой: незакрытое окно блокировало бы следующую.
    return () => dialog?.close();
  }, []);

  const title = { reserve: t.car.reserveTitle, notify: t.car.notifyTitle, testDrive: t.car.testDriveTitle }[mode];
  return (
    <dialog
      ref={ref}
      aria-labelledby="request-title"
      onClose={(event) => !event.currentTarget.open && onClose()}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      className="m-auto max-h-[92dvh] w-[min(42rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl border border-line bg-card text-fg backdrop:bg-black/70"
    >
      <div className="p-5 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="request-title" className="font-display text-2xl leading-tight font-bold">
              {title}
            </h2>
            <p className="mt-2 text-muted">{carName(car)}</p>
          </div>
          <button
            type="button"
            aria-label={t.ui.close}
            onClick={() => ref.current?.close()}
            className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-raised hover:text-fg"
          >
            <X size={22} aria-hidden />
          </button>
        </div>
        {mode === "reserve" ? (
          <>
            <ol className="mt-6 grid gap-3">
              {(car.source === "dealer" ? t.car.flow : t.car.privateFlow).map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-raised text-sm font-semibold">
                    {index + 1}
                  </span>
                  <span className="pt-0.5">{fill(step, { deposit })}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-muted">{t.car.methods}</p>
          </>
        ) : (
          <p className="mt-4 text-muted">{mode === "notify" ? t.car.notifyText : t.car.testDriveText}</p>
        )}
        <div className="mt-6 border-t border-line pt-6">
          {mode === "reserve" ? (
            <PaymentButton carId={car.id} listing={car.source === "private" ? "DEPOSIT" : undefined} />
          ) : (
            <LeadForm
              type={mode === "testDrive" ? "TEST_DRIVE" : "BUY_REQUEST"}
              branches={branches}
              city={car.city}
              carId={car.id}
              context={`${mode === "testDrive" ? "Тест-драйв" : "Сообщить, если бронь отменится"}: ${carName(car)}`}
            />
          )}
        </div>
      </div>
    </dialog>
  );
}

export function CarPage({ car, branches }: { car: CarDetails; branches: BranchDto[] }) {
  const { t, lang, money } = usePreferences();
  const text = useCarText();
  const [mode, setMode] = useState<Mode | null>(null);
  const [plan, setPlan] = useState(() => parsePlan());
  const url = usePageUrl(`/cars/${car.id}`);

  const name = carName(car);
  const price = finalPrice(car);
  useTitle(`${name}, ${money(price)}: ${t.brand} 777`);
  const dealer = car.source === "dealer";
  const deposit = useBookingPrice();
  // Пока другой покупатель платит, кнопка остаётся: он может не успеть, а сам он вернётся к оплате здесь же.
  const reserved = car.status === "RESERVED";
  // У объявления частного продавца нет «сообщить, если освободится»: бронь просто снимается через 48 часов.
  const bookable = dealer || !reserved;
  const message = fill(t.car.whatsappText, { car: name, price: money(price), url });

  const specs = [
    [t.car.year, String(car.year)],
    [t.car.mileage, text.mileage(car)],
    [t.car.engine, text.engine(car)],
    [t.car.gearbox, car.gearbox && t.gearbox[car.gearbox]],
    [t.car.drive, car.drive && t.drive[car.drive]],
    [t.car.body, car.body && t.body[car.body]],
    [t.car.color, car.color?.[lang]],
    [t.car.trim, car.trim],
    [t.car.generation, car.generation],
    [t.car.city, cityName(car.city, t)],
    [t.car.seller, car.sellerName],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <div className="wrap py-6 lg:py-10">
      <Link href="/catalog" className="inline-flex min-h-11 items-center gap-2 rounded font-medium text-muted hover:text-fg">
        <ArrowLeft size={18} aria-hidden />
        {t.car.back}
      </Link>

      <div className="mt-3 grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <div className="min-w-0 lg:row-start-1">
          <Gallery images={car.images} name={name} />
        </div>

        <aside className="rounded-xl bg-card p-5 sm:p-6 lg:sticky lg:top-22 lg:row-span-2">
          <div className="flex items-start justify-between gap-4">
            <p className="flex flex-wrap gap-x-4 gap-y-1 pt-2 text-sm">
              <StatusLabel status={car.status} />
              <SourceBadge source={car.source} />
            </p>
            <FavoriteButton car={car} />
          </div>
          <h1 className="mt-3 font-display text-2xl leading-tight font-bold text-balance xl:text-3xl">{name}</h1>
          <p className="mt-5 flex flex-wrap items-baseline gap-x-3">
            <span className="font-display text-3xl leading-tight font-bold tabular-nums">{money(price)}</span>
            {car.discountUsd > 0 && <s className="text-lg text-muted tabular-nums">{money(car.priceUsd)}</s>}
          </p>
          {bookable && (
            <p className="mt-2 text-muted">
              {t.card.deposit} {deposit}
            </p>
          )}
          {car.status === "IN_TRANSIT" && car.stage && (
            <div className="mt-5">
              <Delivery stage={car.stage} eta={car.eta} />
            </div>
          )}

          <div className="mt-6 grid gap-3">
            {bookable && (
              <button type="button" onClick={() => setMode(reserved ? "notify" : "reserve")} className="btn btn-primary">
                {reserved ? <BellRing size={18} aria-hidden /> : <CalendarClock size={18} aria-hidden />}
                {reserved ? t.car.notify : t.car.reserve}
              </button>
            )}
            {car.whatsapp && (
              <a
                href={whatsappHref(car.whatsapp, message)}
                target="_blank"
                rel="noopener noreferrer"
                className={`btn ${bookable ? "btn-ghost" : "btn-primary"}`}
              >
                <MessageCircle size={18} aria-hidden />
                <span>
                  {t.car.whatsapp}
                  <span className="block text-sm font-normal tabular-nums">{formatPhone(car.whatsapp)}</span>
                </span>
              </a>
            )}
            {car.phone && (
              <a href={`tel:${car.phone}`} className="btn btn-ghost">
                <Phone size={18} aria-hidden />
                {t.car.call}
              </a>
            )}
            {dealer && car.status === "IN_STOCK" && (
              <button type="button" onClick={() => setMode("testDrive")} className="btn btn-ghost">
                <KeyRound size={18} aria-hidden />
                {t.car.testDrive}
              </button>
            )}
          </div>
          {car.isDemo && (
            <p className="mt-5 flex gap-2.5 text-sm text-muted">
              <Info size={18} aria-hidden className="mt-0.5 shrink-0" />
              {t.car.pay.errors.demo}
            </p>
          )}
          {!dealer && (
            <p className="mt-5 flex gap-2.5 text-sm text-muted">
              <Info size={18} aria-hidden className="mt-0.5 shrink-0" />
              {t.car.privateNote}
            </p>
          )}
        </aside>

        <div className="grid min-w-0 gap-10">
          <section aria-labelledby="specs-title">
            <h2 id="specs-title" className="font-display text-xl font-bold">
              {t.car.specs}
            </h2>
            <dl className="mt-4 grid gap-x-10 sm:grid-cols-2">
              {specs.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 border-b border-line py-3">
                  <dt className="text-muted">{label}</dt>
                  <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          {car.options && (
            <section aria-labelledby="options-title">
              <h2 id="options-title" className="font-display text-xl font-bold">
                {t.car.options}
              </h2>
              <ul className="mt-4 grid list-disc gap-x-10 gap-y-2 pl-5 marker:text-accent sm:grid-cols-2">
                {car.options[lang].map((option) => (
                  <li key={option}>{option}</li>
                ))}
              </ul>
            </section>
          )}
          {car.description && (
            <section aria-labelledby="description-title">
              <h2 id="description-title" className="font-display text-xl font-bold">
                {t.car.description}
              </h2>
              <p className="mt-4 max-w-2xl leading-relaxed break-words whitespace-pre-line">{car.description}</p>
            </section>
          )}
        </div>
      </div>

      <section aria-labelledby="calc-title" className="mt-14 lg:mt-20">
        <h2 id="calc-title" className="heading">
          {t.car.calcTitle}
        </h2>
        <div className="mt-6">
          <Calculator
            price={price}
            plan={plan}
            onPlan={setPlan}
            footer={
              <Link href={creditHref(car.id, plan)} className="btn btn-primary w-full">
                {t.car.apply}
              </Link>
            }
          />
        </div>
      </section>

      {mode && <RequestDialog car={car} branches={branches} mode={mode} onClose={() => setMode(null)} />}
    </div>
  );
}
