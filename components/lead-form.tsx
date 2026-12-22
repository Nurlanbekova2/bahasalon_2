"use client";

import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { submitLead } from "@/app/actions";
import { cityName } from "@/lib/catalog";
import type { BranchDto, LeadResult, LeadType } from "@/lib/types";
import { Field, Honeypot, Select } from "./fields";
import { usePreferences } from "./preferences";

type ErrorCode = Extract<LeadResult, { ok: false }>["error"];

/** Заявка менеджеру. children: дополнительные поля, context: заметка менеджеру на русском. */
export function LeadForm({ type, branches, city, carId, context = "", submitLabel, children }: {
  type: LeadType;
  branches: BranchDto[];
  city?: string;
  carId?: string;
  context?: string;
  submitLabel?: string;
  children?: (error: string | undefined) => React.ReactNode;
}) {
  const { t, lang } = usePreferences();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ErrorCode | null>(null);
  const [sent, setSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setError(null);
    startTransition(async () => {
      const result = await submitLead(new FormData(form)).catch((): LeadResult => ({ ok: false, error: "unavailable" }));
      if (result.ok) return setSent(true);
      setError(result.error);
      const selector =
        result.error === "car" ? "[data-car]:placeholder-shown, [data-car]" : `[name="${result.error}"]`;
      formRef.current?.querySelector<HTMLElement>(selector)?.focus();
    });
  };

  if (sent) {
    return (
      <div role="status">
        <CircleCheck size={40} strokeWidth={1.5} aria-hidden className="text-ok" />
        <h3 className="mt-4 text-2xl font-semibold">{t.form.okTitle}</h3>
        <p className="mt-2 text-muted">{t.form.okText}</p>
        <button type="button" onClick={() => setSent(false)} className="btn btn-ghost mt-6">
          {t.form.again}
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="relative grid gap-5 sm:grid-cols-2">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="context" value={context} />
      {carId && <input type="hidden" name="carId" value={carId} />}
      <Honeypot />
      {children?.(error === "car" ? t.form.errors.car : undefined)}
      <Field label={t.form.name} error={error === "name" ? t.form.errors.name : undefined}>
        {(props) => <input {...props} name="name" autoComplete="name" maxLength={150} required className="field" />}
      </Field>
      <Field label={t.form.phone} error={error === "phone" ? t.form.errors.phone : undefined}>
        {(props) => (
          <input {...props} name="phone" type="tel" autoComplete="tel" maxLength={30} placeholder="0555 123 456" required className="field" />
        )}
      </Field>
      {branches.length > 0 && (
        <div className="sm:col-span-2">
          <Select label={t.form.branch} name="branchId" defaultValue={branches.find((b) => b.city === city)?.id}>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {cityName(branch.city, t)}, {branch.name[lang]}
              </option>
            ))}
          </Select>
        </div>
      )}
      <div className="sm:col-span-2">
        <Field label={t.form.comment} optional>
          {(props) => <textarea {...props} name="comment" rows={2} maxLength={1000} className="field" />}
        </Field>
      </div>
      <div className="sm:col-span-2">
        {error === "unavailable" && (
          <p role="alert" className="mb-4 flex gap-2.5 text-danger">
            <CircleAlert size={20} aria-hidden className="mt-0.5 shrink-0" />
            {t.form.errors.unavailable}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-70">
          {pending && <LoaderCircle size={18} aria-hidden className="animate-spin" />}
          {pending ? t.form.sending : (submitLabel ?? t.form.submit)}
        </button>
      </div>
    </form>
  );
}
