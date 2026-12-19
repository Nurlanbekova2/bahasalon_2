"use client";

import Link from "next/link";
import { usePreferences, useTitle } from "@/components/preferences";

export default function NotFound() {
  const { t } = usePreferences();
  useTitle(`${t.notFound.title}: ${t.brand} 777`);
  return (
    <div className="wrap flex flex-col items-start py-20 lg:py-32">
      <h1 className="heading">{t.notFound.title}</h1>
      <p className="mt-4 text-lg text-muted">{t.notFound.text}</p>
      <Link href="/catalog" className="btn btn-primary mt-8">
        {t.notFound.cta}
      </Link>
    </div>
  );
}
