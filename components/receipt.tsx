"use client";

import { ArrowLeft, Download } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { fill } from "@/app/i18n";
import { formatNumber } from "@/lib/format";
import type { Receipt } from "@/lib/types";
import { usePreferences } from "./preferences";

/** Короткий номер для глаз: первые 8 знаков id записи об оплате. */
export const receiptNumber = (id: string) => id.slice(0, 8).toUpperCase();

/**
 * Чек оплаты через Finik. «Скачать PDF» открывает печать браузера: там выбирают «Сохранить как PDF».
 * При печати остаётся только чек (правило .receipt-print в globals.css), а имя файла берётся из заголовка вкладки.
 */
/** embedded: чек сразу на странице после оплаты, без своей ссылки «назад» и отступов страницы. */
export function ReceiptView({ receipt, embedded = false }: { receipt: Receipt; embedded?: boolean }) {
  const { t, lang } = usePreferences();
  const text = t.receipt;
  const number = receiptNumber(receipt.id);
  const Title = embedded ? "h2" : "h1";
  useEffect(() => {
    document.title = `${text.file}-${number}`;
  }, [text.file, number]);

  const rows: [string, string][] = [
    [text.number, number],
    [text.date, receipt.paidAt],
    [text.payer, [receipt.payer, receipt.contact].filter(Boolean).join(", ")],
    [text.purpose, fill(text.items[receipt.item], { car: receipt.title })],
    [text.method, text.finik],
    [text.transaction, receipt.transactionId],
    [text.status, receipt.refund ? text.refund : text.paid],
  ];

  return (
    <div className={embedded ? "" : "wrap py-10 lg:py-16"}>
      <div className={`mb-6 flex flex-wrap items-center gap-3 print:hidden ${embedded ? "justify-start" : "justify-between"}`}>
        {!embedded && (
        <Link href="/account" className="inline-flex min-h-11 items-center gap-2 rounded font-medium text-muted hover:text-fg">
          <ArrowLeft size={18} aria-hidden />
          {text.back}
        </Link>
        )}
        <button type="button" onClick={() => window.print()} className={`btn ${embedded ? "btn-ghost" : "btn-primary"}`}>
          <Download size={18} aria-hidden />
          {text.download}
        </button>
      </div>

      {/* Чек всегда светлый, как бумажный, в любой теме сайта. */}
      <article className={`receipt-print max-w-xl ${embedded ? "" : "mx-auto"} rounded-xl bg-white p-6 text-[#121214] shadow-sm sm:p-10`}>
        <header className="flex items-start justify-between gap-4 border-b border-dashed border-[#c9c9cf] pb-6">
          <div>
            <p className="font-display text-2xl font-extrabold tracking-tight uppercase">
              {t.brand} <span className="text-[#c90f1a]">777</span>
            </p>
            <p className="mt-1 text-sm text-[#5c5c66]">{text.seller}</p>
          </div>
          <div className="text-right">
            <Title className="font-display text-xl font-bold">{text.title}</Title>
            <p className="mt-1 text-sm text-[#5c5c66] tabular-nums">№ {number}</p>
          </div>
        </header>

        <dl className="divide-y divide-[#ececef]">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3">
              <dt className="shrink-0 text-[#5c5c66]">{label}</dt>
              <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-2 flex items-baseline justify-between gap-6 border-t-2 border-[#121214] pt-4">
          <span className="text-lg font-bold">{text.total}</span>
          <span className="font-display text-2xl font-extrabold tabular-nums">
            {formatNumber(receipt.amountKgs, lang)} {t.format.som}
          </span>
        </div>

        <p className="mt-8 text-sm leading-relaxed text-[#5c5c66]">{receipt.refund ? text.refundNote : text.note}</p>
      </article>
    </div>
  );
}
