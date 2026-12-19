"use client";

import { Lightbulb, LightbulbOff, Rotate3d } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "./preferences";
import type { Showroom as Scene } from "./showroom-scene";

const PAINTS = [
  { key: "champagne", color: "#b39a6b" },
  { key: "graphite", color: "#15171b" },
  { key: "pearl", color: "#d9d9d6" },
  { key: "blue", color: "#0d3bb5" },
  { key: "carmine", color: "#8f0c12" },
] as const;

const WHEELS = [
  { key: "black", color: "#08090b" },
  { key: "silver", color: "#b9bcc2" },
  { key: "champagne", color: "#b39a6b" },
] as const;

type Swatch = { key: keyof ReturnType<typeof usePreferences>["t"]["home"]["showroom"]["colors"]; color: string };

function Swatches({ label, options, value, onChange }: {
  label: string;
  options: readonly Swatch[];
  value: string;
  onChange: (color: string) => void;
}) {
  const { t } = usePreferences();
  return (
    <div role="group" aria-label={label} className="flex items-center">
      <span className="mr-1 text-sm text-muted">{label}</span>
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          aria-label={t.home.showroom.colors[option.key]}
          title={t.home.showroom.colors[option.key]}
          aria-pressed={value === option.color}
          onClick={() => onChange(option.color)}
          className="group grid size-9 place-items-center rounded-full sm:size-10"
        >
          <span
            style={{ backgroundColor: option.color }}
            className="size-6 rounded-full border border-muted/60 ring-fg ring-offset-2 ring-offset-bg transition-shadow group-hover:ring-1 group-aria-pressed:ring-2"
          />
        </button>
      ))}
    </div>
  );
}

export function Showroom() {
  const { t } = usePreferences();
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const [paint, setPaint] = useState<string>(PAINTS[1].color);
  const [wheels, setWheels] = useState<string>(WHEELS[1].color);
  const [lights, setLights] = useState(true);
  const [state, setState] = useState<"poster" | "ready" | "failed">("poster");
  const look = useRef({ paint, wheels, lights });

  useEffect(() => {
    look.current = { paint, wheels, lights };
    scene.current?.setLook(look.current);
  }, [paint, wheels, lights]);

  useEffect(() => {
    let cancelled = false;
    // three.js и модель грузим после отрисовки страницы, до этого виден постер.
    const start = async () => {
      try {
        const { createShowroom } = await import("./showroom-scene");
        if (cancelled || !stage.current) return;
        const created = await createShowroom(stage.current, look.current, () => cancelled);
        if (!created) return;
        if (cancelled) return created.dispose();
        created.setLook(look.current);
        scene.current = created;
        setState("ready");
      } catch (error) {
        console.error("3D-сцена не запустилась:", error);
        if (!cancelled) setState("failed");
      }
    };
    const timer = window.setTimeout(start, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      scene.current?.dispose();
      scene.current = null;
      // При уходе со страницы Next сохраняет её состояние, а сцену после возврата создаём заново.
      setState("poster");
    };
  }, []);

  return (
    <div className="relative">
      <div role="img" aria-label={t.home.showroom.label} className="relative aspect-[3/2] w-full sm:aspect-[16/9]">
        <Image
          src="/models/land-cruiser.webp"
          alt=""
          fill
          preload
          fetchPriority="high"
          sizes="(min-width: 1024px) 60vw, 100vw"
          className={`object-contain transition-opacity duration-500 ${state === "ready" ? "opacity-0" : ""}`}
        />
        <div ref={stage} className={`absolute inset-0 transition-opacity duration-500 ${state === "ready" ? "" : "opacity-0"}`} />
      </div>

      {state !== "failed" && (
        <div className="relative mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-x-5 rounded-xl bg-black/55 px-3 py-0.5">
          <Swatches label={t.home.showroom.body} options={PAINTS} value={paint} onChange={setPaint} />
          <Swatches label={t.home.showroom.wheels} options={WHEELS} value={wheels} onChange={setWheels} />
          <button
            type="button"
            aria-pressed={lights}
            onClick={() => setLights(!lights)}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium hover:bg-raised"
          >
            {lights ? <LightbulbOff size={18} aria-hidden /> : <Lightbulb size={18} aria-hidden />}
            {lights ? t.home.showroom.lightsOff : t.home.showroom.lightsOn}
          </button>
          <span className="hidden items-center gap-2 text-sm text-muted 2xl:inline-flex">
            <Rotate3d size={18} aria-hidden />
            {t.home.showroom.hint}
          </span>
        </div>
      )}
    </div>
  );
}
