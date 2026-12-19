"use client";

import { ImagePlus, LoaderCircle, Star, X } from "lucide-react";
import { fill } from "@/app/i18n";
import { MAX_PHOTO_BYTES, MAX_PHOTOS } from "@/lib/listing-rules";
import { usePreferences } from "./preferences";

/** Уменьшает фото до 1600 px и сжимает в JPEG. Заодно удаляются метаданные с координатами съёмки. */
export async function compressPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  try {
    for (const side of [1600, 1200, 900]) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.82, 0.65]) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        if (blob && blob.size <= MAX_PHOTO_BYTES) return blob;
      }
    }
  } finally {
    bitmap.close();
  }
  throw new Error("Фото не удалось сжать");
}

/** Сетка выбранных фото. Первое фото: обложка; onCover добавляет кнопку, которая ставит фото первым. */
export function PhotoPicker<Photo extends { url: string }>({ photos, loading, onAdd, onRemove, onCover }: {
  photos: Photo[];
  loading: boolean;
  onAdd: (files: File[]) => void;
  onRemove: (photo: Photo) => void;
  onCover?: (photo: Photo) => void;
}) {
  const { t } = usePreferences();
  const button = "absolute top-1.5 grid size-11 place-items-center rounded-full bg-bg text-fg";
  return (
    <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {photos.map((photo, index) => (
        <li key={photo.url} className="relative aspect-[4/3] overflow-hidden rounded-lg bg-raised">
          {/* eslint-disable-next-line @next/next/no-img-element -- предпросмотр, оптимизировать нечего */}
          <img src={photo.url} alt={fill(t.car.photo, { n: index + 1, total: photos.length })} className="size-full object-cover" />
          {onCover && index > 0 && (
            <button type="button" aria-label={fill(t.admin.cars.makeCover, { n: index + 1 })} title={fill(t.admin.cars.makeCover, { n: index + 1 })} onClick={() => onCover(photo)} className={`${button} left-1.5 hover:text-accent`}>
              <Star size={18} aria-hidden />
            </button>
          )}
          {onCover && index === 0 && (
            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-bg px-2 py-1 text-sm font-medium">{t.admin.cars.cover}</span>
          )}
          <button type="button" aria-label={fill(t.sell.removePhoto, { n: index + 1 })} onClick={() => onRemove(photo)} className={`${button} right-1.5 hover:text-danger`}>
            <X size={18} aria-hidden />
          </button>
        </li>
      ))}
      {photos.length < MAX_PHOTOS && (
        <li>
          <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-muted px-3 text-center font-medium transition-colors hover:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-signal-text">
            {loading ? <LoaderCircle size={26} aria-hidden className="animate-spin" /> : <ImagePlus size={26} aria-hidden />}
            {t.sell.addPhotos}
            <input
              type="file"
              data-field="photos"
              accept="image/*"
              multiple
              disabled={loading}
              className="sr-only"
              onChange={(event) => {
                const files = [...(event.target.files ?? [])];
                event.target.value = "";
                if (files.length) onAdd(files);
              }}
            />
          </label>
        </li>
      )}
    </ul>
  );
}
