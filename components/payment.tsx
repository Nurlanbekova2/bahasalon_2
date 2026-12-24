"use client";

import { CircleAlert, CircleCheck, LoaderCircle, QrCode, ReceiptText, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fill } from "@/app/i18n";
import { BOOKING_PRICE_KGS, LISTING_PRICE_KGS } from "@/lib/catalog";
import type { BookingState, PaymentError, Receipt } from "@/lib/types";
import { usePreferences, useTitle } from "./preferences";
import { ReceiptView } from "./receipt";

const POLL_MS = 4000;

/** «1 сом»: цена брони не зависит от выбранной на сайте валюты. */
export function useBookingPrice(kgs = BOOKING_PRICE_KGS) {
  const { t } = usePreferences();
  return `${kgs} ${t.format.som}`;
}

/**
 * Кнопка оплаты через Finik. Без listing: бронь автомобиля салона carId.
 * listing DEPOSIT: покупатель бронирует объявление, PLACEMENT: продавец оплачивает размещение.
 */
export function PaymentButton({ carId, listing }: { carId: string; listing?: "DEPOSIT" | "PLACEMENT" }) {
  const { t } = usePreferences();
  const price = useBookingPrice(listing === "PLACEMENT" ? LISTING_PRICE_KGS : BOOKING_PRICE_KGS);
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PaymentError | null>(null);

  // По кнопке «Назад» браузер показывает страницу такой, какой её оставили: с нажатой кнопкой.
  useEffect(() => {
    const reset = () => setLoading(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const pay = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(listing ? "/api/finik/listing-payment" : "/api/finik/create-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(listing ? { listingId: carId, kind: listing } : { workId: carId }),
      });
      const data: { paymentUrl?: string; error?: PaymentError } = await response.json();
      if (data.paymentUrl) return window.location.assign(data.paymentUrl);
      if (data.error === "auth") router.push(listing === "PLACEMENT" ? "/account" : `/account?next=/cars/${carId}`);
      else setError(data.error ?? "unavailable");
    } catch {
      setError("unavailable");
    }
    setLoading(false);
  };

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 flex gap-2.5 text-danger">
          <CircleAlert size={20} aria-hidden className="mt-0.5 shrink-0" />
          {t.car.pay.errors[error]}
        </p>
      )}
      <button type="button" onClick={pay} disabled={loading} className={`btn btn-primary disabled:opacity-70 ${listing === "PLACEMENT" ? "" : "w-full"}`}>
        {loading ? <LoaderCircle size={18} aria-hidden className="animate-spin" /> : <QrCode size={18} aria-hidden />}
        {loading ? t.car.pay.loading : fill(t.car.pay.button, { price })}
      </button>
    </>
  );
}

const ICONS = { paid: CircleCheck, waiting: LoaderCircle, refund: CircleAlert, expired: CircleAlert, notFound: CircleAlert };

/** receipt: чек, когда Finik подтвердил оплату. login: посетитель не вошёл, после входа вернём сюда. */
export function PaymentResult({ booking, receipt, login }: { booking: BookingState | null; receipt: Receipt | null; login: string | null }) {
  const { t } = usePreferences();
  const router = useRouter();
  const state = booking?.state ?? "notFound";
  const placement = booking?.kind === "placement";
  const { title, text } =
    login ? t.car.pay.signIn
    : placement && state !== "notFound" ? t.sell.pay.states[state]
    : booking?.kind === "deposit" && state === "paid" ? t.car.pay.depositPaid
    : t.car.pay.states[state];
  // Объявление после оплаты размещения уже в каталоге, до неё его видно только в личном кабинете.
  const primary = !booking ? null
    : placement ? (state === "paid" ? { href: `/cars/${booking.carId}`, label: t.sell.pay.toListing } : { href: "/account", label: t.sell.pay.toAccount })
    : { href: `/cars/${booking.carId}`, label: t.car.pay.toCar };
  const Icon = ICONS[state];
  useTitle(`${title}: ${t.brand} 777`);

  // Уведомление от Finik приходит на сервер, страница его ждёт.
  useEffect(() => {
    if (state !== "waiting") return;
    const timer = setInterval(() => router.refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [state, router]);

  return (
    <div role="status" className="wrap flex flex-col items-start py-16 lg:py-28">
      <Icon
        size={48}
        strokeWidth={1.5}
        aria-hidden
        className={state === "paid" ? "text-ok" : state === "waiting" ? "animate-spin text-muted" : "text-warn"}
      />
      <h1 className="heading mt-6">{title}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">{fill(text, { car: booking?.title ?? "" })}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        {login && (
          <Link href={`/account?next=${encodeURIComponent(login)}`} className="btn btn-primary">
            <UserRound size={18} aria-hidden />
            {t.nav.login}
          </Link>
        )}
        {primary && (
          <Link href={primary.href} className="btn btn-primary">
            {primary.label}
          </Link>
        )}
        {booking?.receiptId && !receipt && (
          <Link href={`/receipt/${booking.receiptId}`} className="btn btn-ghost">
            <ReceiptText size={18} aria-hidden />
            {t.receipt.open}
          </Link>
        )}
        <Link href="/catalog" className={`btn ${primary || login ? "btn-ghost" : "btn-primary"}`}>
          {t.car.back}
        </Link>
      </div>
      {receipt && (
        <div className="animate-appear mt-12 w-full">
          <ReceiptView receipt={receipt} embedded />
        </div>
      )}
    </div>
  );
}
