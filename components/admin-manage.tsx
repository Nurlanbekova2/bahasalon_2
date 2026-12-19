"use client";

import { ChevronDown, Phone, Plus } from "lucide-react";
import { type FormEvent, useState, useTransition } from "react";
import { saveBranch, setLeadStage } from "@/app/admin/actions";
import { cityName } from "@/lib/catalog";
import { CITIES } from "@/lib/listing-rules";
import { type AdminBranch, type AdminLead, type BranchError, LEAD_STAGES, type LeadStage, type Paged } from "@/lib/types";
import { Empty, Heading, Pager, Tabs } from "./admin-shell";
import { Field, Select } from "./fields";
import { usePreferences } from "./preferences";

function ManageTabs({ current }: { current: "leads" | "branches" }) {
  const { t } = usePreferences();
  return (
    <>
      <Heading>{t.admin.nav.manage}</Heading>
      <Tabs
        label={t.admin.nav.manage}
        current={current}
        items={[
          { key: "leads", href: "/admin/manage", label: t.admin.leads.tab },
          { key: "branches", href: "/admin/manage?tab=branches", label: t.admin.branches.tab },
        ]}
      />
    </>
  );
}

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
          <a href={`tel:${lead.phone}`} className="inline-flex items-center gap-1.5 text-fg underline underline-offset-4">
            <Phone size={15} aria-hidden />
            {lead.phone}
          </a>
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

export function LeadList({ data }: { data: Paged<AdminLead> }) {
  const { t } = usePreferences();
  return (
    <>
      <ManageTabs current="leads" />
      {data.items.length > 0 ? (
        <ul className="mt-6 grid gap-4">
          {data.items.map((lead) => (
            <Lead key={lead.id} lead={lead} />
          ))}
        </ul>
      ) : (
        <Empty>{t.admin.leads.empty}</Empty>
      )}
      <Pager page={data.page} hasMore={data.hasMore} href={(page) => `/admin/manage?page=${page}`} />
    </>
  );
}

type TextField = "nameRu" | "nameKy" | "addressRu" | "addressKy" | "phone" | "coordinates";

function BranchForm({ branch, onSaved }: { branch?: AdminBranch; onSaved?: () => void }) {
  const { t } = usePreferences();
  const b = t.admin.branches;
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<BranchError | "saved" | null>(null);
  // onSubmit, а не action: иначе React очистит форму и после ошибки всё пришлось бы вводить заново.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(async () => {
      setResult(null);
      const error = await saveBranch(branch?.id ?? null, form).catch((): BranchError => "failed");
      setResult(error ?? "saved");
      if (!error) onSaved?.();
    });
  };
  const input = (name: TextField, required = false) => (
    <Field label={b[name]} optional={!required} hint={name === "coordinates" ? b.coordinatesHint : undefined}>
      {(props) => (
        <input
          {...props}
          name={name}
          type={name === "phone" ? "tel" : "text"}
          maxLength={name.startsWith("address") ? 300 : 150}
          required={required}
          defaultValue={branch?.[name] ?? ""}
          className="field"
        />
      )}
    </Field>
  );
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Select label={t.filter.city} name="city" defaultValue={branch?.city ?? CITIES[0]}>
        {CITIES.map((city) => (
          <option key={city} value={city}>
            {cityName(city, t)}
          </option>
        ))}
      </Select>
      {input("phone", true)}
      {input("nameRu", true)}
      {input("nameKy")}
      {input("addressRu", true)}
      {input("addressKy")}
      {input("coordinates")}
      <label className="flex min-h-12 items-center gap-3 self-start sm:mt-6">
        <input type="checkbox" name="isActive" defaultChecked={branch?.isActive ?? true} className="size-5 accent-primary" />
        {b.isActive}
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-70">
          {b.save}
        </button>
        {result && (
          <p role="alert" className={result === "saved" ? "text-ok" : "text-danger"}>
            {result === "saved" ? b.saved : b.errors[result]}
          </p>
        )}
      </div>
    </form>
  );
}

export function BranchList({ branches }: { branches: AdminBranch[] }) {
  const { t } = usePreferences();
  const b = t.admin.branches;
  const [adding, setAdding] = useState(false);
  return (
    <>
      <ManageTabs current="branches" />
      {branches.length === 0 && <p className="mt-6 max-w-2xl leading-relaxed text-muted">{b.hint}</p>}
      <ul className="mt-6 grid gap-4">
        {branches.map((branch) => (
          <li key={branch.id}>
            <details className="group rounded-xl bg-card">
              <summary className="flex items-center gap-4 rounded-xl p-5 sm:px-6 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1 break-words">
                  <strong className="font-semibold">{branch.nameRu}</strong>
                  <span className="text-muted">
                    , {cityName(branch.city, t)}, {branch.phone}
                  </span>
                  {!branch.isActive && <span className="ml-3 text-sm text-warn">{b.hidden}</span>}
                </span>
                <ChevronDown size={20} className="shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                <BranchForm branch={branch} />
              </div>
            </details>
          </li>
        ))}
      </ul>
      {adding ? (
        <section className="mt-4 rounded-xl bg-card p-5 sm:p-6">
          <h2 className="mb-4 font-display text-lg font-bold">{b.add}</h2>
          <BranchForm onSaved={() => setAdding(false)} />
        </section>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="btn btn-primary mt-4">
          <Plus size={18} aria-hidden />
          {b.add}
        </button>
      )}
    </>
  );
}
