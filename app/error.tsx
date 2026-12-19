"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { usePreferences } from "@/components/preferences";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const { t } = usePreferences();
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="wrap flex flex-col items-start py-20 lg:py-32">
      <h1 className="heading">{t.failure.title}</h1>
      <p className="mt-4 text-lg text-muted">{t.failure.text}</p>
      <button type="button" onClick={retry} className="btn btn-primary mt-8">
        <RotateCcw size={18} aria-hidden />
        {t.failure.retry}
      </button>
    </div>
  );
}
