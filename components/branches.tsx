"use client";

import { MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { fill } from "@/app/i18n";
import { catalogHref, cityName, NO_FILTERS } from "@/lib/catalog";
import type { BranchDto, CarCard } from "@/lib/types";
import { Plate } from "./plate";
import { usePageTitle, usePreferences } from "./preferences";

/** Коды регионов на номерных знаках Кыргызстана. */
const REGION: Record<string, string> = { Бишкек: "01", Ош: "02", "Джалал-Абад": "04" };

function mapUrls({ lat, lng, exact }: NonNullable<BranchDto["location"]>) {
  // Точный адрес показываем крупно и с меткой, центр города общим планом без метки.
  const span = exact ? 0.006 : 0.04;
  const embed = new URLSearchParams({ bbox: [lng - span * 2, lat - span, lng + span * 2, lat + span].join(), layer: "mapnik" });
  if (exact) embed.set("marker", `${lat},${lng}`);
  return {
    embed: `https://www.openstreetmap.org/export/embed.html?${embed}`,
    link: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
  };
}

export function Branches({ branches, cars }: { branches: BranchDto[]; cars: CarCard[] }) {
  const { t, lang } = usePreferences();
  usePageTitle("branches");
  return (
    <div className="wrap py-10 lg:py-14">
      <h1 className="heading">{t.branches.title}</h1>
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{t.branches.lead}</p>
      <ul className="mt-10 grid gap-5">
        {branches.map((branch) => {
          const city = cityName(branch.city, t);
          const map = branch.location && mapUrls(branch.location);
          const stock = cars.filter((car) => car.city === branch.city).length;
          return (
            <li key={branch.id ?? branch.city} className="grid overflow-hidden rounded-xl bg-card lg:grid-cols-[1fr_1.4fr]">
              <div className="flex flex-col items-start p-5 sm:p-8">
                <Plate region={REGION[branch.city]} className="text-5xl" />
                <h2 className="mt-6 font-display text-2xl leading-tight font-bold">{branch.name?.[lang] ?? city}</h2>
                <p className="mt-3 text-muted">{branch.address?.[lang] ?? t.branches.soon}</p>
                {stock > 0 && (
                  <Link
                    href={catalogHref({ ...NO_FILTERS, city: branch.city })}
                    className="mt-3 rounded py-1 underline decoration-line underline-offset-4 hover:decoration-fg"
                  >
                    {fill(t.branches.stock, { count: stock })}
                  </Link>
                )}
                <div className="mt-auto flex flex-wrap gap-3 pt-6">
                  {branch.phone && (
                    <a href={`tel:${branch.phone.replace(/[^\d+]/g, "")}`} className="btn btn-primary">
                      <Phone size={18} aria-hidden />
                      {branch.phone}
                    </a>
                  )}
                  {map && (
                    <a href={map.link} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                      <MapPin size={18} aria-hidden />
                      {t.branches.map}
                    </a>
                  )}
                </div>
              </div>
              {map && (
                <iframe
                  src={map.embed}
                  title={fill(t.branches.mapTitle, { city })}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="h-64 w-full border-0 bg-raised lg:h-full lg:min-h-80"
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
