"use client";

import { usePreferences } from "./preferences";

export function SkipLink() {
  const { t } = usePreferences();
  return (
    <a href="#main" className="btn btn-primary sr-only z-50 focus:not-sr-only focus:fixed! focus:top-2 focus:left-2 focus:px-5!">
      {t.ui.skip}
    </a>
  );
}
