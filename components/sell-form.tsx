"use client";

import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";
import { submitListing } from "@/app/actions";
import { fill } from "@/app/i18n";
import { cityName } from "@/lib/catalog";
import { DRIVES, ENGINES, GEARBOXES, MAX_PHOTOS, type SellError } from "@/lib/listing-rules";
import type { SiteUser } from "@/lib/types";
import { Field, Honeypot, Select } from "./fields";
import { compressPhoto, PhotoPicker } from "./photo-picker";
import { usePageTitle, usePreferences } from "./preferences";

type Photo = { blob: Blob; url: string };

const GENERAL_ERRORS: readonly SellError[] = ["limit", "unavailable", "auth"];

/** cities: города филиалов из базы; пока филиалов нет, город вписывают сами. */
export function SellForm({ user, cities }: { user: SiteUser; cities: string[] }) {
  const { t } = usePreferences();
  const [pending, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SellError | null>(null);
  const [sent, setSent] = useState(false);
  // При уходе со страницы Next сохраняет форму, поэтому ссылки на превью в этот момент не отзываем.
  const [photos, setPhotos] = useState<Photo[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const photosId = useId();
  usePageTitle("sell");

  const errorText = (...codes: SellError[]) => (error && codes.includes(error) ? t.sell.errors[error] : undefined);

  const addPhotos = async (files: File[]) => {
    setLoading(true);
    const results = await Promise.allSettled(files.slice(0, MAX_PHOTOS - photos.length).map(compressPhoto));
    const added = results.flatMap((r) => (r.status === "fulfilled" ? [{ blob: r.value, url: URL.createObjectURL(r.value) }] : []));
    setPhotos((current) => [...current, ...added]);
    setError(results.some((r) => r.status === "rejected") ? "photoFormat" : null);
    setLoading(false);
  };
  const removePhoto = (photo: Photo) => {
    URL.revokeObjectURL(photo.url);
    setPhotos(photos.filter((item) => item !== photo));
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    photos.forEach(({ blob }, index) => data.append("photos", blob, `${index}.jpg`));
    setError(null);
    startTransition(async () => {
      const result = await submitListing(data).catch(() => ({ ok: false as const, error: "unavailable" as const }));
      if (result.ok) {
        photos.forEach((photo) => URL.revokeObjectURL(photo.url));
        setPhotos([]);
        setSent(true);
        window.scrollTo({ top: 0 });
        return;
      }
      setError(result.error);
      const name = result.error === "photoFormat" ? "photos" : result.error;
      formRef.current?.querySelector<HTMLElement>(`[name="${name}"], [data-field="${name}"]`)?.focus();
    });
  };

  if (sent) {
    return (
      <div role="status" className="wrap flex flex-col items-start py-16 lg:py-28">
        <CircleCheck size={48} strokeWidth={1.5} aria-hidden className="text-ok" />
        <h1 className="heading mt-6">{t.sell.okTitle}</h1>
        <p className="mt-4 text-lg text-muted">{t.sell.okText}</p>
        <button type="button" onClick={() => setSent(false)} className="btn btn-ghost mt-8">
          {t.sell.another}
        </button>
      </div>
    );
  }

  const input = (name: "brand" | "model" | "year" | "mileage" | "price", placeholder: string, numeric = false) => (
    <Field label={t.sell[name]} error={errorText(name)}>
      {(props) => (
        <input
          {...props}
          name={name}
          placeholder={placeholder}
          inputMode={numeric ? "numeric" : undefined}
          maxLength={numeric ? 12 : 50}
          required
          className="field"
        />
      )}
    </Field>
  );
  const photoError = errorText("photos", "photoFormat");
  const generalError = errorText(...GENERAL_ERRORS);

  return (
    <div className="wrap grid items-start gap-x-16 gap-y-8 py-10 lg:grid-cols-[1fr_1.6fr] lg:py-14">
      <div className="lg:sticky lg:top-28">
        <h1 className="heading">{t.sell.title}</h1>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">{t.sell.lead}</p>
      </div>
      <form ref={formRef} onSubmit={submit} noValidate className="relative grid gap-10 rounded-xl bg-card p-5 sm:p-8">
        <Honeypot />
        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-5 font-display text-xl leading-tight font-bold">{t.sell.carSection}</legend>
          {input("brand", "Toyota")}
          {input("model", "Camry")}
          {input("year", "2018", true)}
          {input("mileage", "95000", true)}
          {input("price", "18500", true)}
          {cities.length > 0 ? (
            <Select label={t.sell.city} name="city" error={errorText("city")} defaultValue={cities[0]}>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {cityName(city, t)}
                </option>
              ))}
            </Select>
          ) : (
            <Field label={t.sell.city} error={errorText("city")}>
              {(props) => <input {...props} name="city" maxLength={50} autoComplete="address-level2" required className="field" />}
            </Field>
          )}
          <Select label={t.filter.engine} name="engine" error={errorText("engine")} defaultValue={ENGINES[0]}>
            {ENGINES.map((engine) => (
              <option key={engine} value={engine}>
                {t.engine[engine]}
              </option>
            ))}
          </Select>
          <Select label={t.car.gearbox} name="gearbox" optional>
            <option value="">{t.sell.notSpecified}</option>
            {GEARBOXES.map((gearbox) => (
              <option key={gearbox} value={gearbox}>
                {t.gearbox[gearbox]}
              </option>
            ))}
          </Select>
          <Select label={t.car.drive} name="drive" optional>
            <option value="">{t.sell.notSpecified}</option>
            {DRIVES.map((drive) => (
              <option key={drive} value={drive}>
                {t.drive[drive]}
              </option>
            ))}
          </Select>
          <div className="sm:col-span-2">
            <Field label={t.sell.description} hint={t.sell.descriptionHint} optional>
              {(props) => <textarea {...props} name="description" rows={4} maxLength={2000} className="field" />}
            </Field>
          </div>
        </fieldset>

        <fieldset aria-describedby={photosId}>
          <legend className="font-display text-xl leading-tight font-bold">{t.sell.photos}</legend>
          <p id={photosId} className={`mt-2 ${photoError ? "text-danger" : "text-muted"}`}>
            {photoError ?? fill(t.sell.photosHint, { max: MAX_PHOTOS })}
          </p>
          <PhotoPicker photos={photos} loading={loading} onAdd={addPhotos} onRemove={removePhoto} />
        </fieldset>

        <fieldset className="grid gap-5 sm:grid-cols-2">
          <legend className="mb-5 font-display text-xl leading-tight font-bold">{t.sell.contactSection}</legend>
          <Field label={t.sell.name} error={errorText("name")}>
            {(props) => <input {...props} name="name" autoComplete="name" defaultValue={user.fullName} maxLength={150} required className="field" />}
          </Field>
          <Field label={t.sell.phone} error={errorText("phone")} hint={t.sell.phoneHint}>
            {(props) => (
              <input {...props} name="phone" type="tel" autoComplete="tel" defaultValue={user.phone ?? ""} maxLength={30} placeholder="0555 123 456" required className="field" />
            )}
          </Field>
          <Field label={t.sell.whatsapp} error={errorText("whatsapp")} hint={t.sell.whatsappHint}>
            {(props) => (
              <input {...props} name="whatsapp" type="tel" defaultValue={user.phone ?? ""} maxLength={30} placeholder="0555 123 456" required className="field" />
            )}
          </Field>
        </fieldset>

        <div>
          {generalError && (
            <p role="alert" className="mb-4 flex gap-2.5 text-danger">
              <CircleAlert size={20} aria-hidden className="mt-0.5 shrink-0" />
              {generalError}
            </p>
          )}
          <button type="submit" disabled={pending || loading} className="btn btn-primary w-full disabled:opacity-70 sm:w-auto sm:min-w-64">
            {pending && <LoaderCircle size={18} aria-hidden className="animate-spin" />}
            {pending ? t.form.sending : t.sell.submit}
          </button>
        </div>
      </form>
    </div>
  );
}
