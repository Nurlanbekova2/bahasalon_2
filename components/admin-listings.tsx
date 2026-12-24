"use client";

import { CalendarClock, Check, CircleCheck, Clock, MessageCircle, Phone, ReceiptText, Upload, X } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { moderate, publishListing } from "@/app/admin/actions";
import { cityName } from "@/lib/catalog";
import { formatDay, formatNumber, whatsappHref } from "@/lib/format";
import { type AdminListing, LISTING_STATUSES, type ListingStatus } from "@/lib/types";
import { Empty, Heading, Tabs } from "./admin-shell";
import { Modal } from "./modal";
import { usePreferences } from "./preferences";

function Listing({ listing }: { listing: AdminListing }) {
  const { t, lang, money } = usePreferences();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const publish = () =>
    startTransition(async () => {
      setFailed(false);
      const done = await publishListing(listing.id).catch(() => false);
      setPublishing(false);
      setFailed(!done);
    });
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
          {listing.status === "approved" && (
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium">
              <span className={`inline-flex items-center gap-1.5 ${listing.published ? "text-ok" : "text-warn"}`}>
                {listing.published ? <CircleCheck size={15} aria-hidden /> : <Clock size={15} aria-hidden />}
                {listing.published ? t.admin.payment.published : t.admin.payment.awaiting}
              </span>
              {listing.receiptId && (
                <Link href={`/receipt/${listing.receiptId}`} className="inline-flex items-center gap-1.5 underline underline-offset-4">
                  <ReceiptText size={15} aria-hidden />
                  {t.receipt.open}
                </Link>
              )}
              {listing.reservedUntil && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock size={15} aria-hidden />
                  {t.admin.payment.reserved}: {formatDay(listing.reservedUntil, t)}
                </span>
              )}
            </p>
          )}
          {listing.description && <p className="mt-3 max-w-2xl break-words whitespace-pre-line">{listing.description}</p>}
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <a href={`tel:${listing.phone}`} className="inline-flex items-center gap-1.5 underline underline-offset-4">
              <Phone size={15} aria-hidden />
              {listing.phone}
            </a>
            {listing.whatsapp && (
              <a
                href={whatsappHref(listing.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 underline underline-offset-4"
              >
                <MessageCircle size={15} aria-hidden />
                WhatsApp {listing.whatsapp}
              </a>
            )}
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
          {listing.status === "approved" && !listing.published && (
            <button type="button" disabled={pending} onClick={() => setPublishing(true)} className="btn btn-primary disabled:opacity-70">
              <Upload size={18} aria-hidden />
              {t.admin.payment.publish}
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
      <Modal open={publishing} title={t.admin.payment.publishTitle} onClose={() => setPublishing(false)} size="sm">
        <p className="leading-relaxed text-muted">{t.admin.payment.publishText}</p>
        <div className="mt-7 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => setPublishing(false)} className="btn btn-ghost">
            {t.admin.cars.cancel}
          </button>
          <button type="button" disabled={pending} onClick={publish} className="btn btn-primary disabled:opacity-70">
            {t.admin.payment.publish}
          </button>
        </div>
      </Modal>
    </li>
  );
}

export type RequestCounts = Record<ListingStatus | "leads", number>;

/** Раздел «Заявки»: объявления продавцов и обращения покупателей. */
export function RequestTabs({ current, counts }: { current: ListingStatus | "leads"; counts: RequestCounts }) {
  const { t } = usePreferences();
  const tabs = [...LISTING_STATUSES.map((key) => ({ key, label: t.admin.status[key] })), { key: "leads" as const, label: t.admin.leads.tab }];
  return (
    <>
      <Heading>{t.admin.nav.listings}</Heading>
      <Tabs
        label={t.admin.nav.listings}
        current={current}
        items={tabs.map((tab) => ({ ...tab, href: `/admin/listings?status=${tab.key}`, count: counts[tab.key] }))}
      />
    </>
  );
}

export function Moderation({ status, counts, listings }: {
  status: ListingStatus;
  counts: RequestCounts;
  listings: AdminListing[];
}) {
  const { t } = usePreferences();
  return (
    <>
      <RequestTabs current={status} counts={counts} />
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
