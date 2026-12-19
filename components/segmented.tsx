"use client";

type Props<T extends string> = {
  label: string;
  value: T;
  options: readonly { value: T; label: string; hint?: string }[];
  onChange: (value: T) => void;
  className?: string;
};

export function Segmented<T extends string>({ label, value, options, onChange, className = "" }: Props<T>) {
  return (
    <div role="group" aria-label={label} className={`inline-flex rounded-lg border border-line p-0.5 ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          title={option.hint}
          onClick={() => onChange(option.value)}
          className="min-h-9 flex-1 rounded-md px-3 text-sm font-semibold whitespace-nowrap text-muted transition-colors hover:text-fg aria-pressed:bg-raised aria-pressed:text-fg"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
