"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { fill } from "@/app/i18n";
import { CarPhoto } from "./car-bits";
import { usePreferences } from "./preferences";

export function Gallery({ images, name }: { images: string[]; name: string }) {
  const { t } = usePreferences();
  const [index, setIndex] = useState(0);
  const total = images.length;
  const go = (step: number) => setIndex((index + step + total) % total);
  const photoLabel = (n: number) => fill(t.car.photo, { n, total });
  const arrow = "absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-bg text-fg hover:text-accent";

  return (
    <section
      aria-label={t.car.photos}
      onKeyDown={(event) => {
        if (total < 2) return;
        if (event.key === "ArrowLeft") go(-1);
        if (event.key === "ArrowRight") go(1);
      }}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-raised sm:aspect-[16/10]">
        <CarPhoto
          key={images[index]}
          src={images[index] ?? null}
          alt={total > 1 ? `${name}. ${photoLabel(index + 1)}` : name}
          sizes="(min-width: 1024px) 840px, 100vw"
          preload={index === 0}
        />
        {total > 1 && (
          <>
            <button type="button" aria-label={t.car.prev} onClick={() => go(-1)} className={`${arrow} left-3`}>
              <ChevronLeft size={22} aria-hidden />
            </button>
            <button type="button" aria-label={t.car.next} onClick={() => go(1)} className={`${arrow} right-3`}>
              <ChevronRight size={22} aria-hidden />
            </button>
          </>
        )}
      </div>
      {total > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto p-1">
          {images.map((image, i) => (
            <li key={image} className="shrink-0">
              <button
                type="button"
                aria-label={photoLabel(i + 1)}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className="relative block h-16 w-24 overflow-hidden rounded-lg opacity-60 transition-opacity hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:outline-2 aria-[current=true]:outline-accent"
              >
                <CarPhoto src={image} alt="" sizes="96px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
