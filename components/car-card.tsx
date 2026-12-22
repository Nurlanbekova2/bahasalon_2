"use client";

import { ArrowRight, MapPin, Tag } from "lucide-react";
import Link from "next/link";
import { carName, cityName, finalPrice, isHot } from "@/lib/catalog";
import type { CarCard as Car } from "@/lib/types";
import { CarPhoto, FavoriteButton, SourceBadge, StatusLabel } from "./car-bits";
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
          sizes="(min-width: 1024px) 430px, 50vw"
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {isHot(car) && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-primary px-1.5 py-1 text-xs font-semibold sm:top-3 sm:left-3 sm:gap-1.5 sm:px-2.5 sm:py-1.5 sm:text-sm text-on-primary">
            <Tag size={15} aria-hidden />
            <span className="max-sm:sr-only">{t.card.hot}</span>
          </span>
        )}
        {/* Покупатель сразу видит, что машину нельзя забрать сегодня */}
        {car.status !== "IN_STOCK" && (
          <span className="absolute bottom-2 left-2 rounded-md bg-bg px-1.5 py-1 text-xs sm:bottom-3 sm:left-3 sm:px-2.5 sm:py-1.5 sm:text-sm">
            <StatusLabel status={car.status} />
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-2.5 sm:p-5">
        <h3 className="text-sm leading-tight font-bold break-words uppercase sm:text-xl">
          {/* Ссылка накрывает всю карточку, сердечко лежит выше неё */}
          <Link href={`/cars/${car.id}`} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-signal-text">
            {car.brand} {car.model}
          </Link>
        </h3>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 text-sm text-muted sm:text-base">
          {car.year}
          <span className="inline-flex items-center gap-1">
            <MapPin size={15} aria-hidden />
            {cityName(car.city, t)}
          </span>
          {/* Машину продаёт не салон: покупатель видит это сразу, как и в админ-панели. */}
          {car.source === "private" && <SourceBadge source="private" />}
        </p>
        <div className="mt-auto pt-3 sm:pt-5">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-[clamp(0.8rem,4.2vw,1.125rem)] font-bold tabular-nums sm:text-2xl">{money(finalPrice(car))}</span>
            {car.discountUsd > 0 && <s className="text-xs text-muted sm:text-base tabular-nums">{money(car.priceUsd)}</s>}
          </p>
          <p aria-hidden className="mt-4 hidden items-center gap-2 font-semibold sm:flex text-accent">
            {t.card.more}
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
          </p>
        </div>
      </div>
      <FavoriteButton car={car} className="absolute top-1 right-1 z-10 max-sm:scale-85 sm:top-3 sm:right-3" />
    </article>
  );
}
