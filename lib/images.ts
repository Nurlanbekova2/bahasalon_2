import "server-only";
import { MAX_PHOTO_BYTES } from "./listing-rules";

/** Тип определяем по содержимому: имени и заявленному типу файла доверять нельзя. */
function sniffImage(bytes: Uint8Array): string | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Содержимое загруженных фото или null, если хотя бы один файл слишком большой или не картинка. */
export async function readImages(files: File[]) {
  if (files.some((file) => file.size > MAX_PHOTO_BYTES)) return null;
  const images = [];
  for (const file of files) {
    const data = new Uint8Array(await file.arrayBuffer());
    const contentType = sniffImage(data);
    if (!contentType) return null;
    images.push({ contentType, data });
  }
  return images;
}
