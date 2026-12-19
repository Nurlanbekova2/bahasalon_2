"use client";

import { ArrowRight, BadgeCheck, MapPin, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { formatDay } from "@/lib/format";
import { usePageTitle, usePreferences } from "./preferences";

export function About() {
  const { t } = usePreferences();
  usePageTitle("about");
  return (
    <div className="wrap py-10 lg:py-14">
      <section className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <h1 className="heading">{t.about.title}</h1>
          <p className="mt-6 text-xl leading-relaxed font-medium">{t.about.lead}</p>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">{t.about.text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/catalog" className="btn btn-primary">
              {t.about.catalog}
              <ArrowRight size={18} aria-hidden />
            </Link>
            <Link href="/branches" className="btn btn-ghost">
              <MapPin size={18} aria-hidden />
              {t.about.branches}
            </Link>
          </div>
        </div>
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-raised">
          <Image
            src="/about.webp"
            alt={t.about.photoAlt}
            fill
            preload
            sizes="(min-width: 1344px) 680px, (min-width: 1024px) 52vw, 100vw"
            className="object-cover object-[38%_50%]"
          />
        </div>
      </section>

      <section aria-labelledby="reviews-title" className="mt-20 lg:mt-28">
        <h2 id="reviews-title" className="heading">
          {t.about.reviewsTitle}
        </h2>
        <ul className="mt-8 gap-5 md:columns-2 lg:columns-3">
          {t.about.reviews.map((review) => (
            <li key={review.author} className="mb-5 break-inside-avoid rounded-xl bg-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <span role="img" aria-label={t.about.stars} className="flex gap-0.5 text-[#f5a623]">
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} size={18} fill="currentColor" aria-hidden />
                  ))}
                </span>
                <time dateTime={review.date} className="text-sm text-muted">
                  {formatDay(review.date, t)} {review.date.slice(0, 4)}
                </time>
              </div>
              <blockquote className="mt-4 text-lg leading-relaxed">{review.text}</blockquote>
              {review.text !== review.original && (
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {t.about.original}: <span lang="ky">{review.original}</span>
                </p>
              )}
              <p className="mt-5 font-semibold break-words">{review.author}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-ok">
                <BadgeCheck size={16} aria-hidden />
                {t.about.confirmed}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
