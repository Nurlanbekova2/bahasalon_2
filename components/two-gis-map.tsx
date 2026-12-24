"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Карта 2ГИС через MapGL JS API. Ему нужен ключ (бесплатный демо-ключ выдают на platform.2gis.ru):
 * NEXT_PUBLIC_2GIS_KEY в .env и в настройках Vercel. Без ключа карты нет, остаётся ссылка в 2ГИС.
 */
const KEY = process.env.NEXT_PUBLIC_2GIS_KEY ?? "";
export const HAS_2GIS_MAP = KEY !== "";
const LOADER = "https://mapgl.2gis.com/api/js/v1";

type LatLng = { lat: number; lng: number };
type LngLat = [number, number];
type GlMap = {
  destroy(): void;
  setCenter(center: LngLat): void;
  setZoom(zoom: number): void;
  on(event: "click", fn: (event: { lngLat: LngLat }) => void): void;
};
type GlMarker = { destroy(): void; setCoordinates(point: LngLat): void };
type MapGl = {
  Map: new (el: HTMLElement, options: { key: string; center: LngLat; zoom: number; lang?: string }) => GlMap;
  Marker: new (map: GlMap, options: { coordinates: LngLat }) => GlMarker;
};
declare global {
  interface Window {
    mapgl?: MapGl;
  }
}

let loading: Promise<MapGl> | null = null;
function loadMapGl(): Promise<MapGl> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = LOADER;
    script.async = true;
    script.onload = () => (window.mapgl ? resolve(window.mapgl) : reject(new Error("2ГИС не загрузился")));
    script.onerror = () => {
      loading = null;
      reject(new Error("2ГИС не загрузился"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** Центр Кыргызстана: так карта открывается, пока точка не выбрана. Это только вид карты, не данные филиала. */
const OVERVIEW: { center: LngLat; zoom: number } = { center: [74.6, 41.6], zoom: 6 };

/**
 * Карта 2ГИС с меткой. point: где метка (null: без метки).
 * onPick: если передан, нажатие на карту ставит метку и сообщает координаты.
 * Без ключа 2ГИС ничего не рисует: проверяйте HAS_2GIS_MAP.
 */
export function TwoGisMap({ point, onPick, label, failedText, className = "" }: {
  point: LatLng | null;
  onPick?: (point: LatLng) => void;
  label: string;
  failedText: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<GlMap | null>(null);
  const marker = useRef<GlMarker | null>(null);
  const api = useRef<MapGl | null>(null);
  const pick = useRef(onPick);
  const [failed, setFailed] = useState(false);
  // Растёт, когда карта готова: тогда ставим метку.
  const [ready, setReady] = useState(0);
  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  // Карта создаётся один раз; новые координаты двигают метку, а не пересоздают карту.
  useEffect(() => {
    if (!HAS_2GIS_MAP) return;
    let cancelled = false;
    loadMapGl()
      .then((mapgl) => {
        if (cancelled || !box.current) return;
        api.current = mapgl;
        map.current = new mapgl.Map(box.current, { key: KEY, ...OVERVIEW, lang: "ru" });
        map.current.on("click", ({ lngLat: [lng, lat] }) => pick.current?.({ lat, lng }));
        setReady((value) => value + 1);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      marker.current?.destroy();
      map.current?.destroy();
      map.current = null;
      marker.current = null;
    };
  }, []);

  const [lat, lng] = [point?.lat, point?.lng];
  useEffect(() => {
    const [mapgl, current] = [api.current, map.current];
    if (!mapgl || !current) return;
    if (lat === undefined || lng === undefined) {
      marker.current?.destroy();
      marker.current = null;
      return;
    }
    const at: LngLat = [lng, lat];
    if (marker.current) marker.current.setCoordinates(at);
    else marker.current = new mapgl.Marker(current, { coordinates: at });
    current.setCenter(at);
    current.setZoom(16);
  }, [lat, lng, ready]);

  if (!HAS_2GIS_MAP) return null;
  return (
    <div role="region" aria-label={label} className={`relative overflow-hidden bg-raised ${className}`}>
      <div ref={box} className="absolute inset-0" />
      {failed && <p className="absolute inset-0 grid place-items-center p-6 text-center text-muted">{failedText}</p>}
    </div>
  );
}

/** Ссылка в 2ГИС: по координатам точно, иначе поиском по адресу. */
export function twoGisLink(point: LatLng | null, query: string) {
  return point ? `https://2gis.kg/?m=${point.lng},${point.lat}/17` : `https://2gis.kg/search/${encodeURIComponent(query)}`;
}
