"use client";

import { ArrowLeft, LoaderCircle, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState, useTransition } from "react";
import { deleteCar, saveCar } from "@/app/admin/actions";
import { type Dict, fill } from "@/app/i18n";
import { BODIES, type CarError, DRIVES, ENGINES, GEARBOXES, MAX_PHOTOS, VEHICLE_STATUSES } from "@/lib/listing-rules";
import type { AdminCar, AdminCarForm, Engine, Paged, VehicleStatus } from "@/lib/types";
import { Empty, Heading, Pager } from "./admin-shell";
import { Field, Select } from "./fields";
import { ConfirmDelete } from "./modal";
import { compressPhoto, PhotoPicker } from "./photo-picker";
import { usePreferences } from "./preferences";

const statusName = (status: VehicleStatus, t: Dict) => (status === "SOLD" ? t.admin.cars.sold : t.status[status]);

function CarRow({ car }: { car: AdminCar }) {
  const { t, money } = usePreferences();
  const c = t.admin.cars;
  return (
    <li>
      <Link
        href={car.href}
        prefetch={false}
        className="flex items-center gap-4 rounded-xl border border-line bg-card p-3 transition-colors hover:border-muted sm:gap-5 sm:p-4"
      >
        <span className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-raised sm:h-20 sm:w-28">
          {/* eslint-disable-next-line @next/next/no-img-element -- фото уже сжато при загрузке */}
          {car.image && <img src={car.image} alt="" loading="lazy" className="size-full object-cover" />}
        </span>
        <span className="min-w-0 flex-1">
          <strong className="block font-semibold break-words">{car.title}</strong>
          <span className="mt-1 block text-sm text-muted">
            {car.seller ? `${c.privateSeller}: ${car.seller}, ${car.branch}` : car.branch}, {car.at}
            {car.isHotDeal && `, ${c.hot.toLowerCase()}`}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <strong className="block font-semibold">{money(car.priceUsd)}</strong>
          <span className={`mt-1 block text-sm ${car.status === "IN_STOCK" ? "text-ok" : "text-muted"}`}>{statusName(car.status, t)}</span>
        </span>
      </Link>
    </li>
  );
}

/** data: автомобили салона; listings: объявления частных продавцов, которые сейчас видны в каталоге. */
export function CarList({ data, listings }: { data: Paged<AdminCar>; listings: AdminCar[] }) {
  const { t } = usePreferences();
  const c = t.admin.cars;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Heading>{t.admin.nav.cars}</Heading>
        <Link href="/admin/cars/edit" prefetch={false} className="btn btn-primary">
          <Plus size={18} aria-hidden />
          {c.add}
        </Link>
      </div>
      <h2 className="mt-8 font-display text-lg font-bold">{c.stockTitle}</h2>
      {data.items.length > 0 ? (
        <ul className="mt-4 grid gap-3">
          {data.items.map((car) => (
            <CarRow key={car.id} car={car} />
          ))}
        </ul>
      ) : (
        <Empty>{c.empty}</Empty>
      )}
      <Pager page={data.page} hasMore={data.hasMore} href={(page) => `/admin/cars?page=${page}`} />

      <h2 className="mt-12 font-display text-lg font-bold">{c.privateTitle}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{c.privateHint}</p>
      {listings.length > 0 ? (
        <ul className="mt-4 grid gap-3">
          {listings.map((car) => (
            <CarRow key={car.id} car={car} />
          ))}
        </ul>
      ) : (
        <Empty>{c.privateEmpty}</Empty>
      )}
    </>
  );
}

type Photo = { id?: string; blob?: Blob; url: string };
type Branch = { id: string; nameRu: string };

/** car: null для нового автомобиля, undefined, если запрошенный не найден. */
export function CarEditor({ car, branches }: { car: AdminCarForm | null | undefined; branches: Branch[] }) {
  const { t } = usePreferences();
  const c = t.admin.cars;
  const router = useRouter();
  // Next держит закрытую страницу в памяти: после сохранения форму создаём заново, чтобы в ней не остались старые данные.
  const [version, setVersion] = useState(0);
  const onDone = () => {
    setVersion((value) => value + 1);
    router.push("/admin/cars");
  };
  return (
    <>
      <Link href="/admin/cars" prefetch={false} className="mb-4 inline-flex min-h-11 items-center gap-2 text-muted hover:text-fg">
        <ArrowLeft size={18} aria-hidden />
        {c.back}
      </Link>
      <Heading>{car ? c.edit : c.add}</Heading>
      {car === undefined ? (
        <Empty>{c.notFound}</Empty>
      ) : branches.length === 0 ? (
        <div className="mt-6 rounded-xl bg-card p-6">
          <p>{c.noBranches}</p>
          <Link href="/admin/branches" prefetch={false} className="btn btn-primary mt-5">
            {c.toBranches}
          </Link>
        </div>
      ) : (
        <CarForm key={`${car?.id}-${version}`} car={car} branches={branches} onDone={onDone} />
      )}
    </>
  );
}

type InputName =
  | "brand" | "model" | "year" | "engineVolume" | "mileageKm" | "colorRu" | "trimName" | "vin"
  | "priceUsd" | "discountUsd" | "depositAmountUsd" | "whatsapp";

function CarForm({ car, branches, onDone }: { car: AdminCarForm | null; branches: Branch[]; onDone: () => void }) {
  const { t } = usePreferences();
  const c = t.admin.cars;
  const [pending, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<CarError | null>(null);
  const [photos, setPhotos] = useState<Photo[]>(car?.photos ?? []);
  const [engine, setEngine] = useState<Engine>(car?.engineType ?? "PETROL");
  const [deletion, setDeletion] = useState<"asked" | "failed" | null>(null);
  const [deleting, startDeleting] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const errorText = (...codes: CarError[]) => (error && codes.includes(error) ? c.errors[error] : undefined);

  const addPhotos = async (files: File[]) => {
    setLoading(true);
    const results = await Promise.allSettled(files.slice(0, MAX_PHOTOS - photos.length).map(compressPhoto));
    const added = results.flatMap((r) => (r.status === "fulfilled" ? [{ blob: r.value, url: URL.createObjectURL(r.value) }] : []));
    setPhotos((current) => [...current, ...added]);
    setError(results.some((r) => r.status === "rejected") ? "photoFormat" : null);
    setLoading(false);
  };
  const removePhoto = (photo: Photo) => {
    if (photo.blob) URL.revokeObjectURL(photo.url);
    setPhotos(photos.filter((item) => item !== photo));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    for (const { id, blob } of photos) {
      form.append("order", id ?? "new");
      if (blob) form.append("photos", blob, "photo.jpg");
    }
    setError(null);
    startTransition(async () => {
      const problem = await saveCar(car?.id ?? null, form).catch((): CarError => "failed");
      if (!problem) return onDone();
      setError(problem);
      const name = problem === "vinTaken" ? "vin" : problem === "photoFormat" ? "photos" : problem;
      formRef.current?.querySelector<HTMLElement>(`[name="${name}"], [data-field="${name}"]`)?.focus();
    });
  };
  const remove = () => {
    if (!car) return;
    startDeleting(async () => {
      if (await deleteCar(car.id).catch(() => false)) onDone();
      else setDeletion("failed");
    });
  };

  const input = (name: InputName, label: string, options: { numeric?: boolean; optional?: boolean; hint?: string; placeholder?: string } = {}) => (
    <Field label={label} error={name === "vin" ? errorText("vin", "vinTaken") : name === "trimName" ? undefined : errorText(name)} optional={options.optional} hint={options.hint}>
      {(props) => (
        <input
          {...props}
          name={name}
          inputMode={options.numeric ? "decimal" : undefined}
          maxLength={options.numeric ? 12 : 80}
          placeholder={options.placeholder}
          // Ноль в необязательном поле значит «не задано».
          defaultValue={options.optional ? car?.[name] || "" : (car?.[name] ?? "")}
          className="field"
        />
      )}
    </Field>
  );
  const choice = <T extends string>(name: string, label: string, items: readonly T[], names: Record<T, string>, value: T) => (
    <Select label={label} name={name} defaultValue={value}>
      {items.map((item) => (
        <option key={item} value={item}>
          {names[item]}
        </option>
      ))}
    </Select>
  );
  const section = "grid gap-5 rounded-xl bg-card p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-3";
  const photoError = errorText("photos", "photoFormat");

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="mt-6 grid gap-5">
      <section className="rounded-xl bg-card p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold">{t.sell.photos}</h2>
        <p role={photoError ? "alert" : undefined} className={`mt-2 ${photoError ? "text-danger" : "text-muted"}`}>
          {photoError ?? fill(c.photosHint, { max: MAX_PHOTOS })}
        </p>
        <PhotoPicker
          photos={photos}
          loading={loading}
          onAdd={addPhotos}
          onRemove={removePhoto}
          onCover={(photo) => setPhotos([photo, ...photos.filter((item) => item !== photo)])}
        />
      </section>

      <section className={section}>
        <h2 className="font-display text-lg font-bold sm:col-span-2 xl:col-span-3">{c.main}</h2>
        {input("brand", t.filter.brand, { placeholder: "Toyota" })}
        {input("model", t.filter.model, { placeholder: "Camry" })}
        {input("year", t.car.year, { numeric: true, placeholder: "2022" })}
        {choice("bodyType", t.car.body, BODIES, t.body, car?.bodyType ?? "SEDAN")}
        <Select label={t.filter.engine} name="engineType" value={engine} onChange={(event) => setEngine(event.target.value as Engine)}>
          {ENGINES.map((item) => (
            <option key={item} value={item}>
              {t.engine[item]}
            </option>
          ))}
        </Select>
        {input("engineVolume", engine === "ELECTRIC" ? c.battery : c.volume, { numeric: true, placeholder: engine === "ELECTRIC" ? "75" : "2.5" })}
        {choice("transmission", t.car.gearbox, GEARBOXES, t.gearbox, car?.transmission ?? "AUTOMATIC")}
        {choice("driveType", t.car.drive, DRIVES, t.drive, car?.driveType ?? "FWD")}
        {input("mileageKm", `${t.car.mileage}, ${t.card.km}`, { numeric: true, placeholder: "45000" })}
        {input("colorRu", t.car.color)}
        {input("trimName", t.car.trim, { optional: true })}
        {input("vin", c.vin, { hint: c.vinHint })}
        <div className="sm:col-span-2 xl:col-span-3">
          <Field label={t.car.options} hint={c.optionsHint} optional>
            {(props) => <textarea {...props} name="options" rows={4} maxLength={3000} defaultValue={car?.options} className="field" />}
          </Field>
        </div>
      </section>

      <section className={section}>
        <h2 className="font-display text-lg font-bold sm:col-span-2 xl:col-span-3">{c.sale}</h2>
        {input("priceUsd", c.price, { numeric: true, placeholder: "25000" })}
        {input("discountUsd", c.discount, { numeric: true, optional: true })}
        {input("depositAmountUsd", c.deposit, { numeric: true, optional: true, hint: c.depositHint })}
        <Select label={c.branch} name="branchId" defaultValue={car?.branchId ?? branches[0].id} error={errorText("branch")}>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.nameRu}
            </option>
          ))}
        </Select>
        {input("whatsapp", c.whatsapp, { optional: true, hint: c.whatsappHint, placeholder: "0555 123 456" })}
        <div>
          {choice("status", c.status, VEHICLE_STATUSES, { ...t.status, SOLD: c.sold }, car?.status ?? "IN_STOCK")}
          <p className="mt-1.5 text-sm text-muted">{c.statusHint}</p>
        </div>
        <label className="flex min-h-12 items-center gap-3 self-start sm:mt-6">
          <input type="checkbox" name="isHotDeal" defaultChecked={car?.isHotDeal} className="size-5 accent-primary" />
          {c.hot}
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending || loading} className="btn btn-primary min-w-48 disabled:opacity-70">
          {pending && <LoaderCircle size={18} className="animate-spin" aria-hidden />}
          {pending ? c.saving : c.save}
        </button>
        {car && (
          <button type="button" disabled={pending} onClick={() => setDeletion("asked")} className="btn btn-ghost text-danger disabled:opacity-70">
            <Trash2 size={18} aria-hidden />
            {c.delete}
          </button>
        )}
        {error && (
          <p role="alert" className="max-w-xl text-danger">
            {c.errors[error]}
          </p>
        )}
      </div>
      {car && (
        <ConfirmDelete
          open={deletion !== null}
          title={fill(c.deleteTitle, { car: `${car.brand} ${car.model} ${car.year}` })}
          text={c.deleteText}
          confirm={c.deleteConfirm}
          cancel={c.cancel}
          pending={deleting}
          error={deletion === "failed" ? c.deleteFailed : null}
          onConfirm={remove}
          onClose={() => setDeletion(null)}
        />
      )}
    </form>
  );
}
