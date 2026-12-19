"use client";

import { ArrowLeftRight, ArrowRight, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { brandsOf, catalogHref, isTaken } from "@/lib/catalog";
import type { CarCard as Car } from "@/lib/types";
import { BrandLogo } from "./brand-logo";
import { CarCard } from "./car-card";
import { useAccountName, usePageTitle, usePreferences } from "./preferences";
import { QuickSearch } from "./quick-search";

const FEATURED = 6;

export function Home({ cars }: { cars: Car[] }) {
  const { t } = usePreferences();
  const signedIn = useAccountName() !== "";
  usePageTitle("home");
  const brands = brandsOf(cars);
  // Занятые автомобили на главной не нужны, если есть свободные.
  const featured = [...cars].sort((a, b) => Number(isTaken(a)) - Number(isTaken(b))).slice(0, FEATURED);

  return (
    <>
      {/* Первый экран тёмный в обеих темах */}
      <section data-theme="dark" className="relative overflow-x-clip bg-bg text-fg">
        <div className="relative">
          {/* На телефоне и планшете вертикальный кадр под текстом, на компьютере широкий справа */}
          <div className="absolute inset-0 lg:bottom-auto lg:left-[max(0px,calc((100vw-84rem)/2))] lg:h-[min(50vw,46rem)]">
            <picture>
              <source media="(min-width: 1024px)" srcSet="/hero-car.webp" />
              <img src="/hero-car-tall.webp" alt="" fetchPriority="high" className="size-full object-cover object-[50%_70%] lg:object-right" />
            </picture>
            <div aria-hidden className="absolute inset-0 bg-linear-to-b from-bg/75 to-transparent to-65% lg:hidden" />
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-bg to-transparent lg:h-40" />
          </div>
          <div className="wrap relative grid pt-10 pb-[68vw] sm:pb-[52vw] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:min-h-[36rem] lg:items-center lg:pt-8 lg:pb-0">
            <div className="relative z-10">
              <p className="mb-4 flex items-center gap-3 text-sm font-semibold tracking-[0.08em] uppercase">
                <span aria-hidden className="h-0.5 w-7 bg-primary" />
                {t.home.kicker}
              </p>
              <h1 className="text-[clamp(2.25rem,1.4rem+3.4vw,4rem)] leading-[1.02] font-extrabold tracking-[-0.025em] uppercase">
                {t.home.titleA} <span className="block text-accent">{t.home.titleB}</span>
              </h1>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-[#d2d2d7]">{t.home.lead}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/catalog" className="btn btn-primary">
                  {t.home.browse}
                  <ArrowRight size={18} aria-hidden />
                </Link>
                <Link href={signedIn ? "/sell" : "/trade-in"} className="btn border border-white/40 bg-black/40 hover:border-white">
                  {signedIn ? <Plus size={18} aria-hidden /> : <ArrowLeftRight size={18} aria-hidden />}
                  {signedIn ? t.home.sell : t.nav.tradeIn}
                </Link>
              </div>
            </div>
          </div>
        </div>
        <div className="wrap relative mt-5 pb-6">
          <QuickSearch cars={cars} />
          {brands.length > 0 && (
            <nav aria-label={t.home.brands} className="mt-4 flex gap-1 overflow-x-auto rounded-xl bg-[#f1f1f2] p-2 text-[#121214]">
              {brands.map(({ brand }) => (
                <Link
                  key={brand}
                  href={catalogHref({ brand: [brand] })}
                  className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-lg px-5 text-lg font-extrabold tracking-tight whitespace-nowrap uppercase transition-colors hover:bg-white hover:text-[#c90f1a]"
                >
                  <BrandLogo brand={brand} />
                  {brand}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </section>

      <section aria-labelledby="featured-title" className="wrap py-16 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="featured-title" className="heading">
            {t.home.featured}
          </h2>
          <Link href="/catalog" className="btn btn-ghost">
            {t.home.all}
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
        {featured.length > 0 ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        ) : (
          <p className="mt-8 text-lg text-muted">{t.home.empty}</p>
        )}
      </section>

      <section aria-labelledby="guide-title" className="border-y border-line bg-card">
        <div className="wrap py-16 lg:py-20">
          <h2 id="guide-title" className="heading">
            {t.home.guide}
          </h2>
          <ol className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
            {t.home.steps.map((step, index) => (
              <li key={step.title} className="border-t-2 border-accent pt-5">
                <h3 className="text-xl font-semibold">
                  {index + 1}. {step.title}
                </h3>
                <p className="mt-2 leading-relaxed text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="sell-title" className="wrap flex flex-wrap items-end justify-between gap-x-12 gap-y-8 py-16 lg:py-24">
        <div>
          <h2 id="sell-title" className="heading">
            {t.home.sellTitle}
          </h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">{t.home.sellText}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={signedIn ? "/sell" : "/account"} className="btn btn-primary">
            {signedIn ? <Plus size={18} aria-hidden /> : <UserRound size={18} aria-hidden />}
            {signedIn ? t.home.sell : t.home.register}
          </Link>
          <Link href="/trade-in" className="btn btn-ghost">
            <ArrowLeftRight size={18} aria-hidden />
            {t.home.tradeText}
          </Link>
        </div>
      </section>
    </>
  );
}
