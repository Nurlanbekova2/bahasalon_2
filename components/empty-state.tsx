import type { LucideIcon } from "lucide-react";

/**
 * Пустой список: что именно пусто, почему и что сделать дальше.
 * children: что сейчас выбрано (например, активные фильтры), actions: кнопки следующего шага.
 */
export function EmptyState({ icon: Icon, title, text, children, actions, className = "" }: {
  icon: LucideIcon;
  title: string;
  text?: string | null;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div role="status" className={`animate-appear flex flex-col items-center rounded-xl bg-card px-6 py-14 text-center ${className}`}>
      <Icon size={36} strokeWidth={1.5} aria-hidden className="text-muted" />
      <h2 className="mt-4 text-xl font-semibold text-balance">{title}</h2>
      {text && <p className="mt-2 max-w-md leading-relaxed text-muted">{text}</p>}
      {children}
      {actions && <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}
