"use client";

import { BadgeCheck, CarFront, CircleCheck, Clock, Heart, Truck, UserRound } from "lucide-react";
import Image from "next/image";
import { carName } from "@/lib/catalog";
import { formatDay, formatNumber } from "@/lib/format";
import type { CarCard, CarSource, PublicStatus, Stage } from "@/lib/types";
import { useFavorites, usePreferences } from "./preferences";

const STATUS_STYLE: Record<PublicStatus, { icon: typeof Clock; className: string }> = {
  IN_STOCK: { icon: CircleCheck, className: "text-ok" },
  IN_TRANSIT: { icon: Truck, className: "text-signal-text" },
  LOCKED_FOR_PAYMENT: { icon: Clock, className: "text-warn" },
  RESERVED: { icon: Clock, className: "text-warn" },
};

export function StatusLabel({ status }: { status: PublicStatus }) {
  const { t } = usePreferences();
  const { icon: Icon, className } = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold ${className}`}>
      <Icon size={16} aria-hidden />
      {t.status[status]}
    </span>
  );
}

export function SourceBadge({ source }: { source: CarSource }) {
  const { t } = usePreferences();
  const Icon = source === "dealer" ? BadgeCheck : UserRound;
  return (
    <span className="inline-flex items-center gap-1.5 text-muted">
      <Icon size={16} aria-hidden />
      {t.source[source]}
    </span>
  );
}

const STAGES: Stage[] = ["PURCHASED", "SHIPPED", "AT_BORDER", "CUSTOMS_CLEARANCE", "ARRIVED_AT_BRANCH"];

export function Delivery({ stage, eta }: { stage: Stage; eta: string | null }) {
  const { t } = usePreferences();
  const current = STAGES.indexOf(stage);
  return (
    <div>
      <div className="flex gap-1" aria-hidden>
        {STAGES.map((item, index) => (
          <span key={item} className={`h-1 flex-1 rounded-full ${index <= current ? "bg-signal" : "bg-line"}`} />
        ))}
      </div>
      <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm">
        <span className="font-medium">{t.stage[stage]}</span>
        {eta && (
          <span className="text-muted">
            {t.card.arrival} {formatDay(eta, t)}
          </span>
        )}
      </p>
    </div>
  );
}

export function FavoriteButton({ car, className = "" }: { car: CarCard; className?: string }) {
  const { t } = usePreferences();
  const { ids, toggle } = useFavorites();
  const saved = ids.includes(car.id);
  const label = saved ? t.card.unsave : t.card.save;
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`${label}: ${carName(car)}`}
      title={label}
      onClick={() => toggle(car.id)}
      className={`grid size-11 shrink-0 place-items-center rounded-full bg-bg text-fg transition-colors hover:text-accent aria-pressed:text-accent ${className}`}
    >
      <Heart size={20} aria-hidden fill={saved ? "currentColor" : "none"} />
    </button>
  );
}

export function CarPhoto({ src, alt, sizes, preload, className = "" }: {
  src: string | null;
  alt: string;
  sizes: string;
  preload?: boolean;
  className?: string;
}) {
  const { t } = usePreferences();
  if (!src) {
    return (
      <div className="grid size-full place-content-center justify-items-center gap-2 text-sm text-muted">
        <CarFront size={36} strokeWidth={1.25} aria-hidden />
        {t.card.noPhoto}
      </div>
    );
  }
  // Оптимизируются только файлы из public: внешние фото и фото объявлений уже сжаты.
  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized={!src.startsWith("/cars/")}
      sizes={sizes}
      preload={preload}
      className={`object-cover ${className}`}
    />
  );
}

/** «Бензин, 3,5 л», для электромобиля ёмкость батареи. */
export function useCarText() {
  const { t, lang } = usePreferences();
  return {
    mileage: (car: CarCard) => (car.mileageKm ? `${formatNumber(car.mileageKm, lang)} ${t.card.km}` : t.card.isNew),
    engine: (car: CarCard) => {
      if (!car.engineVolume) return t.engine[car.engine];
      const volume = formatNumber(car.engineVolume, lang, Number.isInteger(car.engineVolume) ? 0 : 1);
      return `${t.engine[car.engine]}, ${volume} ${car.engine === "ELECTRIC" ? t.card.kwh : t.card.l}`;
    },
  };
}
