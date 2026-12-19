"use client";

import { Check, Phone, X } from "lucide-react";
import { useState, useTransition } from "react";
import { moderate } from "@/app/admin/actions";
import { cityName } from "@/lib/catalog";
import { formatDay, formatNumber } from "@/lib/format";
import { type AdminListing, LISTING_STATUSES, type ListingStatus } from "@/lib/types";
import { Empty, Heading, Tabs } from "./admin-shell";
import { usePreferences } from "./preferences";

function Listing({ listing }: { listing: AdminListing }) {
  const { t, lang, money } = usePreferences();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const decide = (status: "approved" | "rejected") =>
    startTransition(async () => {
      setFailed(false);
      setFailed(!(await moderate(listing.id, status).catch(() => false)));
    });
  const specs = [
    `${formatNumber(listing.mileageKm, lang)} ${t.card.km}`,
    t.engine[listing.engine],
    listing.gearbox && t.gearbox[listing.gearbox],
    listing.drive && t.drive[listing.drive],
    cityName(listing.city, t),
  ];
  return (
    <li className="rounded-xl bg-card p-5 sm:p-6">
      <div className="flex gap-2 overflow-x-auto p-1">
        {listing.photos.map((photo) => (
          <a key={photo} href={photo} target="_blank" rel="noopener noreferrer" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- закрытое фото, оптимизатор его не получит */}
            <img src={photo} alt={t.car.photos} loading="lazy" className="h-32 w-44 rounded-lg bg-raised object-cover" />
          </a>
        ))}
      </div>
      <div className="mt-4 grid gap-x-10 gap-y-5 lg:grid-cols-[1fr_auto]">
        <div className="min-w-0">
          <h2 className="font-display text-xl leading-tight font-bold">
            {listing.brand} {listing.model} {listing.year}, {money(listing.priceUsd)}
          </h2>
          <p className="mt-2 text-muted">{specs.filter(Boolean).join(", ")}</p>
          {listing.description && <p className="mt-3 max-w-2xl break-words whitespace-pre-line">{listing.description}</p>}
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <a href={`tel:${listing.phone}`} className="inline-flex items-center gap-1.5 underline underline-offset-4">
              <Phone size={15} aria-hidden />
              {listing.phone}
            </a>
            <span>{listing.sellerName}</span>
            <span className="text-muted">
              {t.admin.submitted}: {formatDay(listing.createdAt, t)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-3">
          {listing.status !== "approved" && (
            <button type="button" disabled={pending} onClick={() => decide("approved")} className="btn btn-primary disabled:opacity-70">
              <Check size={18} aria-hidden />
              {t.admin.approve}
            </button>
          )}
          {listing.status !== "rejected" && (
            <button type="button" disabled={pending} onClick={() => decide("rejected")} className="btn btn-ghost disabled:opacity-70">
              <X size={18} aria-hidden />
              {listing.status === "approved" ? t.admin.withdraw : t.admin.reject}
            </button>
          )}
        </div>
      </div>
      {failed && (
        <p role="alert" className="mt-4 text-danger">
          {t.admin.errors.failed}
        </p>
      )}
    </li>
  );
}

export function Moderation({ status, counts, listings }: {
  status: ListingStatus;
  counts: Record<ListingStatus, number>;
  listings: AdminListing[];
}) {
  const { t } = usePreferences();
  return (
    <>
      <Heading>{t.admin.nav.listings}</Heading>
      <Tabs
        label={t.filter.status}
        current={status}
        items={LISTING_STATUSES.map((item) => ({ key: item, href: `/admin/listings?status=${item}`, label: t.admin.status[item], count: counts[item] }))}
      />
      {listings.length > 0 ? (
        <ul className="mt-6 grid gap-5">
          {listings.map((listing) => (
            <Listing key={listing.id} listing={listing} />
          ))}
        </ul>
      ) : (
        <Empty>{t.admin.empty}</Empty>
      )}
    </>
  );
}
