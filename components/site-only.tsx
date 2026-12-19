"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { Suspense } from "react";

function Outside({ children }: { children: React.ReactNode }) {
  return useSelectedLayoutSegment() === "admin" ? null : children;
}

/** Шапка и подвал сайта: в админ-панели их нет, у неё своё меню. */
export function SiteOnly({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={children}>
      <Outside>{children}</Outside>
    </Suspense>
  );
}
