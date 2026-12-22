"use client";

import { CircleCheck, LoaderCircle, Pencil, Phone, Plus } from "lucide-react";
import { type FormEvent, useEffect, useId, useState, useTransition } from "react";
import { saveBranch, setLeadStage } from "@/app/admin/actions";
import { fill } from "@/app/i18n";
import { cityName } from "@/lib/catalog";
import { type AdminBranch, type AdminLead, type BranchError, LEAD_STAGES, type LeadStage, type Paged } from "@/lib/types";
import { type RequestCounts, RequestTabs } from "./admin-listings";
import { Empty, Heading, Pager } from "./admin-shell";
import { Field, Select } from "./fields";
import { Modal } from "./modal";
import { usePreferences } from "./preferences";

function Lead({ lead }: { lead: AdminLead }) {
  const { t } = usePreferences();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const change = (stage: LeadStage) =>
    startTransition(async () => {
      setFailed(false);
      setFailed(!(await setLeadStage(lead.id, stage).catch(() => false)));
    });
  return (
    <li className="grid gap-x-8 gap-y-4 rounded-xl bg-card p-5 sm:grid-cols-[1fr_15rem] sm:p-6">
      <div className="min-w-0">
        <h2 className="font-display text-lg leading-tight font-bold break-words">
          {t.admin.leads.types[lead.type]}: {lead.name}
        </h2>
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          {lead.phone && (
            <a href={`tel:${lead.phone}`} className="inline-flex items-center gap-1.5 text-fg underline underline-offset-4">
              <Phone size={15} aria-hidden />
              {lead.phone}
            </a>
          )}
          {lead.car && <span>{lead.car}</span>}
          <span>{lead.branch}</span>
          <span className="tabular-nums">{lead.at}</span>
        </p>
        {lead.notes && <p className="mt-3 max-w-2xl break-words whitespace-pre-line">{lead.notes}</p>}
      </div>
      <Select
        label={t.admin.leads.stage}
        value={lead.stage}
        disabled={pending}
        error={failed ? t.admin.errors.failed : undefined}
        onChange={(event) => change(event.target.value as LeadStage)}
      >
        {LEAD_STAGES.map((stage) => (
          <option key={stage} value={stage}>
            {t.admin.leads.stages[stage]}
          </option>
        ))}
      </Select>
    </li>
  );
}

export function LeadList({ data, counts }: { data: Paged<AdminLead>; counts: RequestCounts }) {
  const { t } = usePreferences();
  return (
    <>
      <RequestTabs current="leads" counts={counts} />
      {data.items.length > 0 ? (
        <ul className="mt-6 grid gap-4">
          {data.items.map((lead) => (
            <Lead key={lead.id} lead={lead} />
          ))}
        </ul>
      ) : (
        <Empty>{t.admin.leads.empty}</Empty>
      )}
      <Pager page={data.page} hasMore={data.hasMore} href={(page) => `/admin/listings?status=leads&page=${page}`} />
    </>
  );
}

type TextField = "city" | "nameRu" | "nameKy" | "addressRu" | "addressKy" | "phone" | "coordinates";
const REQUIRED: readonly TextField[] = ["city", "phone", "nameRu", "addressRu"];

/** Форма филиала в модальном окне. cities: уже заведённые города, чтобы не писать их по-разному. */
function BranchForm({ branch, cities, onDirty, onSaved }: {
  branch?: AdminBranch;
  cities: string[];
  onDirty: () => void;
  onSaved: () => void;
}) {
  const { t } = usePreferences();
  const b = t.admin.branches;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<BranchError | null>(null);
  const citiesId = useId();
  // onSubmit, а не action: иначе React очистит форму и после ошибки всё пришлось бы вводить заново.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(async () => {
      setError(null);
      const problem = await saveBranch(branch?.id ?? null, form).catch((): BranchError => "failed");
      if (problem) setError(problem);
      else onSaved();
    });
  };
  const input = (name: TextField) => {
    const label = name === "city" ? t.filter.city : b[name];
    const hint = name === "coordinates" ? b.coordinatesHint : name === "city" ? b.cityHint : undefined;
    return (
      <Field label={label} optional={!REQUIRED.includes(name)} hint={hint}>
        {(props) => (
          <input
            {...props}
            name={name}
            type={name === "phone" ? "tel" : "text"}
            maxLength={name === "city" ? 50 : name.startsWith("address") ? 300 : 150}
            required={REQUIRED.includes(name)}
            list={name === "city" ? citiesId : undefined}
            autoComplete="off"
            defaultValue={branch?.[name] ?? ""}
            className="field"
          />
        )}
      </Field>
    );
  };
  return (
    <form onSubmit={submit} onInput={onDirty} className="grid gap-4 sm:grid-cols-2">
      <datalist id={citiesId}>
        {cities.map((city) => (
          <option key={city} value={city} />
        ))}
      </datalist>
      {input("city")}
      {input("phone")}
      {input("nameRu")}
      {input("nameKy")}
      {input("addressRu")}
      {input("addressKy")}
      {input("coordinates")}
      <label className="flex min-h-14 items-center gap-3 self-start">
        <input type="checkbox" name="isActive" defaultChecked={branch?.isActive ?? true} className="size-5 accent-primary" />
        {b.isActive}
      </label>
      {error && (
        <p role="alert" className="text-danger sm:col-span-2">
          {b.errors[error]}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className="btn btn-primary min-w-40 disabled:opacity-70">
          {pending && <LoaderCircle size={18} aria-hidden className="animate-spin" />}
          {b.save}
        </button>
      </div>
    </form>
  );
}

export function BranchList({ branches }: { branches: AdminBranch[] }) {
  const { t } = usePreferences();
  const b = t.admin.branches;
  // undefined: окно закрыто, null: новый филиал.
  const [editing, setEditing] = useState<AdminBranch | null | undefined>(undefined);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState(false);
  const cities = [...new Set(branches.map((branch) => branch.city))];

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(false), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const open = (branch: AdminBranch | null) => {
    setDirty(false);
    setEditing(branch);
  };
  const add = (
    <button type="button" onClick={() => open(null)} className="btn btn-primary">
      <Plus size={18} aria-hidden />
      {b.add}
    </button>
  );
  return (
    <>
      <Heading>{t.admin.nav.branches}</Heading>
      <p className="mt-6 max-w-2xl leading-relaxed text-muted">{b.hint}</p>
      <ul className="mt-6 grid gap-3 empty:hidden">
        {branches.map((branch) => (
          <li key={branch.id} className="flex flex-wrap items-center gap-4 rounded-xl bg-card p-5 sm:px-6">
            <span className="min-w-0 flex-1 break-words">
              <strong className="font-semibold">{branch.nameRu}</strong>
              <span className="text-muted">
                , {cityName(branch.city, t)}, {branch.phone}
              </span>
              {!branch.isActive && <span className="ml-3 text-sm text-warn">{b.hidden}</span>}
            </span>
            <button type="button" onClick={() => open(branch)} className="btn btn-ghost">
              <Pencil size={16} aria-hidden />
              {b.edit}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4">{add}</div>

      <Modal
        open={editing !== undefined}
        title={editing ? fill(b.editTitle, { name: editing.nameRu }) : b.add}
        dirty={dirty}
        onClose={() => setEditing(undefined)}
      >
        <BranchForm
          key={editing?.id ?? "new"}
          branch={editing ?? undefined}
          cities={cities}
          onDirty={() => setDirty(true)}
          onSaved={() => {
            setEditing(undefined);
            setToast(true);
          }}
        />
      </Modal>
      {toast && (
        <p role="status" className="animate-appear fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg bg-fg px-4 py-3 font-medium text-bg shadow-lg">
          <CircleCheck size={18} aria-hidden />
          {b.saved}
        </p>
      )}
    </>
  );
}
