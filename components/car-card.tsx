"use client";

import { ArrowRight, MapPin, Tag } from "lucide-react";
import Link from "next/link";
import { carName, cityName, finalPrice, isHot } from "@/lib/catalog";
import type { CarCard as Car } from "@/lib/types";
import { CarPhoto, FavoriteButton, StatusLabel } from "./car-bits";
import { usePreferences } from "./preferences";

/** Короткая карточка. Все характеристики открываются по нажатию, на странице автомобиля. */
export function CarCard({ car }: { car: Car }) {
  const { t, money } = usePreferences();

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-card transition-colors hover:border-muted">
      <div className="relative aspect-[16/10] shrink-0 overflow-hidden bg-raised">
        <CarPhoto
          src={car.image}
          alt={carName(car)}
          sizes="(min-width: 1024px) 430px, (min-width: 640px) 50vw, 100vw"
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {isHot(car) && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-sm font-semibold text-on-primary">
            <Tag size={15} aria-hidden />
            {t.card.hot}
          </span>
        )}
        {/* Покупатель сразу видит, что машину нельзя забрать сегодня */}
        {car.status !== "IN_STOCK" && (
          <span className="absolute bottom-3 left-3 rounded-md bg-bg px-2.5 py-1.5 text-sm">
            <StatusLabel status={car.status} />
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-xl leading-tight font-bold uppercase">
          {/* Ссылка накрывает всю карточку, сердечко лежит выше неё */}
          <Link href={`/cars/${car.id}`} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-signal-text">
            {car.brand} {car.model}
          </Link>
        </h3>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 text-muted">
          {car.year}
          <span className="inline-flex items-center gap-1">
            <MapPin size={15} aria-hidden />
            {cityName(car.city, t)}
          </span>
        </p>
        <div className="mt-auto pt-5">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-2xl font-bold tabular-nums">{money(finalPrice(car))}</span>
            {car.discountUsd > 0 && <s className="text-muted tabular-nums">{money(car.priceUsd)}</s>}
          </p>
          <p aria-hidden className="mt-4 flex items-center gap-2 font-semibold text-accent">
            {t.card.more}
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
          </p>
        </div>
      </div>
      <FavoriteButton car={car} className="absolute top-3 right-3 z-10" />
    </article>
  );
}
