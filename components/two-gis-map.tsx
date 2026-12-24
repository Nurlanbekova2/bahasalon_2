"use client";

import { Minus, Plus } from "lucide-react";
import { type PointerEvent, useEffect, useRef, useState } from "react";

/**
 * Карта 2ГИС без ключа: собираем её из квадратов-картинок, которые 2ГИС отдаёт открыто
 * (tile0…tile3.maps.2gis.com). Метка, перетаскивание и масштаб сделаны здесь же.
 */

type LatLng = { lat: number; lng: number };
type Pixel = { x: number; y: number };

const TILE = 256;
const MIN_ZOOM = 5;
const MAX_ZOOM = 18;
const PLACE_ZOOM = 16;
/** Весь Кыргызстан: так карта открывается, пока точка не выбрана. Это только вид карты, не данные филиала. */
const OVERVIEW = { center: { lat: 41.3, lng: 74.7 }, zoom: 6 };
/** Сдвиг меньше этого считаем нажатием, а не перетаскиванием. */
const CLICK_SLOP = 5;

const tileUrl = (x: number, y: number, z: number) => `https://tile${(x + y) % 4}.maps.2gis.com/tiles?x=${x}&y=${y}&z=${z}&v=1`;

/** Точка в пиксели всей карты на этом масштабе (проекция Меркатора, как у 2ГИС). */
function project({ lat, lng }: LatLng, zoom: number): Pixel {
  const size = TILE * 2 ** zoom;
  const sin = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}

function unproject({ x, y }: Pixel, zoom: number): LatLng {
  const size = TILE * 2 ** zoom;
  const n = Math.PI - (2 * Math.PI * y) / size;
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng: (x / size) * 360 - 180 };
}

const viewOf = (point: LatLng | null) => (point ? { center: point, zoom: PLACE_ZOOM } : OVERVIEW);
const keyOf = (point: LatLng | null) => (point ? `${point.lat},${point.lng}` : "");

/**
 * Карта 2ГИС с меткой. point: где метка (null: без метки).
 * onPick: если передан, нажатие на карту ставит метку и сообщает координаты.
 */
export function TwoGisMap({ point, onPick, label, zoomIn, zoomOut, className = "" }: {
  point: LatLng | null;
  onPick?: (point: LatLng) => void;
  label: string;
  zoomIn: string;
  zoomOut: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState(() => viewOf(point));
  // Новая точка (другой филиал или координаты вписали вручную): переносим карту к ней.
  const [shown, setShown] = useState(keyOf(point));
  if (shown !== keyOf(point)) {
    setShown(keyOf(point));
    if (point) setView((current) => ({ center: point, zoom: Math.max(current.zoom, PLACE_ZOOM) }));
  }
  const drag = useRef<{ id: number; start: Pixel; center: Pixel; moved: boolean } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { zoom } = view;
  const center = project(view.center, zoom);
  const left = center.x - size.w / 2;
  const top = center.y - size.h / 2;
  const count = 2 ** zoom;

  const tiles: { key: string; src: string; x: number; y: number }[] = [];
  if (size.w > 0) {
    for (let ty = Math.max(0, Math.floor(top / TILE)); ty <= Math.min(count - 1, Math.floor((top + size.h) / TILE)); ty++) {
      for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + size.w) / TILE); tx++) {
        const wrapped = ((tx % count) + count) % count;
        tiles.push({ key: `${zoom}/${tx}/${ty}`, src: tileUrl(wrapped, ty, zoom), x: tx * TILE - left, y: ty * TILE - top });
      }
    }
  }
  const pin = point ? project(point, zoom) : null;

  const zoomBy = (step: number) =>
    setView((current) => ({ ...current, zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, current.zoom + step)) }));

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest("button, a")) return;
    drag.current = { id: event.pointerId, start: { x: event.clientX, y: event.clientY }, center, moved: false };
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.start.x;
    const dy = event.clientY - current.start.y;
    if (!current.moved && Math.hypot(dx, dy) < CLICK_SLOP) return;
    if (!current.moved) {
      current.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setView((view) => ({ ...view, center: unproject({ x: current.center.x - dx, y: current.center.y - dy }, view.zoom) }));
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    drag.current = null;
    if (!current || current.moved || !onPick) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const picked = unproject({ x: left + event.clientX - rect.left, y: top + event.clientY - rect.top }, zoom);
    onPick({ lat: Number(picked.lat.toFixed(6)), lng: Number(picked.lng.toFixed(6)) });
  };

  return (
    <div
      ref={box}
      role="region"
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => (drag.current = null)}
      onDoubleClick={(event) => !(event.target as HTMLElement).closest("button, a") && zoomBy(1)}
      className={`relative isolate overflow-hidden bg-[#f2efe9] select-none ${onPick ? "cursor-crosshair touch-none" : "cursor-grab touch-pan-y active:cursor-grabbing"} ${className}`}
    >
      {tiles.map((tile) => (
        // eslint-disable-next-line @next/next/no-img-element -- много мелких картинок карты, оптимизация Next тут не нужна
        <img
          key={tile.key}
          src={tile.src}
          alt=""
          draggable={false}
          width={TILE}
          height={TILE}
          className="pointer-events-none absolute max-w-none"
          style={{ left: tile.x, top: tile.y }}
        />
      ))}
      {pin && (
        <svg
          viewBox="0 0 32 44"
          aria-hidden
          className="pointer-events-none absolute z-10 h-11 w-8 -translate-x-1/2 -translate-y-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
          style={{ left: pin.x - left, top: pin.y - top }}
        >
          <path d="M16 0C7.2 0 0 7 0 15.7 0 27.5 16 44 16 44s16-16.5 16-28.3C32 7 24.8 0 16 0Z" fill="#d71921" />
          <circle cx="16" cy="15.5" r="6" fill="#fff" />
        </svg>
      )}
      <div className="absolute top-3 right-3 z-20 grid overflow-hidden rounded-lg bg-white text-neutral-900 shadow-md">
        <button type="button" onClick={() => zoomBy(1)} disabled={zoom >= MAX_ZOOM} aria-label={zoomIn} className="grid size-10 place-items-center hover:bg-neutral-100 disabled:opacity-40">
          <Plus size={18} aria-hidden />
        </button>
        <button type="button" onClick={() => zoomBy(-1)} disabled={zoom <= MIN_ZOOM} aria-label={zoomOut} className="grid size-10 place-items-center border-t border-neutral-200 hover:bg-neutral-100 disabled:opacity-40">
          <Minus size={18} aria-hidden />
        </button>
      </div>
      <a
        href="https://2gis.kg"
        target="_blank"
        rel="noopener noreferrer"
        className="absolute right-0 bottom-0 z-20 bg-white/80 px-1.5 py-0.5 text-[11px] text-neutral-700"
      >
        © 2ГИС
      </a>
    </div>
  );
}

/** Ссылка в 2ГИС: карточка филиала, иначе метка по координатам, иначе поиск по адресу. */
export function twoGisLink(point: LatLng | null, query: string, card: string | null = null) {
  if (card) return card;
  return point ? `https://2gis.kg/geo/${point.lng},${point.lat}` : `https://2gis.kg/search/${encodeURIComponent(query)}`;
}
