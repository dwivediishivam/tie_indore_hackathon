import { ChevronDown, CircleCheck, CircleExclamationPoint, Info, LoaderCircle, type LucideIcon, TriangleExclamationPoint } from "lucide-react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Buta } from "../motifs";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dark";
type Size = "sm" | "md" | "lg";
type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/** Button styles for <button>, <a> and file-picker <label> alike. */
export function buttonClass({ variant = "secondary", size = "md", icon = false, className }: { variant?: Variant; size?: Size; icon?: boolean; className?: string } = {}) {
  return cn(
    "inline-flex shrink-0 cursor-pointer select-none items-center justify-center rounded-lg text-center font-semibold leading-5 transition-colors disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    VARIANTS[variant], icon ? ICON_SIZES[size] : SIZES[size], className,
  );
}

export function Button({ variant, size, icon, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; icon?: boolean }) {
  return <button className={buttonClass({ variant, size, icon, className })} {...props} />;
}

export const controlClass = "w-full rounded-lg border border-line-strong bg-surface text-sm text-ink shadow-xs transition-colors placeholder:text-faint hover:border-faint focus-visible:border-brand focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/15 disabled:cursor-not-allowed disabled:opacity-60";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClass, "h-10 px-3", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(controlClass, "block px-3 py-2 leading-relaxed", className)} {...props} />;
}

/** Native select with the house chevron; className sizes the wrapper (full width by default). */
export function Select({ className = "w-full", size = "md", ...props }: Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> & { size?: "sm" | "md" }) {
  return (
    <span className={cn("relative inline-grid min-w-0", className)}>
      <select className={cn(controlClass, "appearance-none truncate pl-3 pr-9", size === "sm" ? "h-8" : "h-10")} {...props} />
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
    </span>
  );
}

/** A labelled form control; the label wraps the control so they stay associated. */
export function Field({ label, hint, className, children }: { label: ReactNode; hint?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <label className={cn("grid content-start gap-1.5", className)}>
      <span className="text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const cardClass = "rounded-xl border border-line bg-surface p-4 shadow-xs sm:p-5";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(cardClass, className)} {...props} />;
}

export function CardHeader({ title, description, action, as: Heading = "h2", className }: { title: ReactNode; description?: ReactNode; action?: ReactNode; as?: "h2" | "h3"; className?: string }) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2", className)}>
      <div className="min-w-0">
        <Heading className="text-base font-semibold leading-6">{title}</Heading>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function Badge({ tone = "neutral", dot = false, className, children }: { tone?: Tone; dot?: boolean; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium [&_svg:not([class*='size-'])]:size-3.5", TONES[tone], className)}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/** Pill button; pass `selected` to make it a toggle, `primary` for a suggested next step. */
export function Chip({ selected, primary, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; primary?: boolean }) {
  return (
    <button type="button" aria-pressed={selected} className={cn(
      "inline-flex min-h-8 items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4",
      selected ? "border-ink bg-ink text-white" : primary ? "border-brand bg-brand text-white hover:bg-brand-hover" : "border-line-strong bg-surface text-ink hover:bg-subtle",
      className,
    )} {...props} />
  );
}

/** An on/off switch with its label. */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (next: boolean) => void; label: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className="group inline-flex items-center gap-2.5 text-sm font-medium disabled:opacity-50">
      <span className={cn("relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors", checked ? "bg-brand" : "bg-line-strong")}>
        <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow-xs transition-transform", checked ? "translate-x-4.5" : "translate-x-0.5")} />
      </span>
      {label}
    </button>
  );
}

/** A small set of mutually exclusive buttons, such as Desktop / Phone. */
export function Segmented<T extends string>({ label, value, options, onChange, size = "md", className }: {
  label: string; value: T; options: readonly (readonly [T, ReactNode])[]; onChange: (value: T) => void; size?: "sm" | "md"; className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex gap-1 rounded-lg bg-subtle", size === "sm" ? "p-0.5" : "p-1", className)}>
      {options.map(([id, text]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
          className={cn("inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-sm", size === "sm" ? "min-h-7" : "min-h-8", " font-medium transition-colors [&_svg:not([class*='size-'])]:size-4",
            value === id ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink")}>{text}</button>
      ))}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-2xl">
        <h1 className="text-balance font-display text-[1.75rem] leading-8 sm:text-3xl sm:leading-9">{title}</h1>
        {description && <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Alert({ tone = "danger", className, children }: { tone?: Exclude<Tone, "neutral" | "brand">; className?: string; children: ReactNode }) {
  const Icon = ALERT_ICONS[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm leading-5", ALERTS[tone], className)}>
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, action, className, children }: { icon: LucideIcon; title: string; action?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <div className={cn("flex flex-col items-center rounded-xl border border-dashed border-line-strong bg-surface px-6 py-10 text-center", className)}>
      <span className="grid size-10 place-items-center rounded-full bg-subtle text-muted"><Icon aria-hidden className="size-5" /></span>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export const Spinner = ({ className }: { className?: string }) => <LoaderCircle aria-hidden className={cn("size-4 animate-spin motion-reduce:animate-none", className)} />;

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand text-white"><Buta className="size-5" /></span>
      {!compact && <span className="font-display text-xl leading-none">Vyapar Setu</span>}
    </span>
  );
}

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand text-white shadow-xs hover:bg-brand-hover",
  secondary: "border border-line-strong bg-surface text-ink shadow-xs hover:bg-subtle",
  ghost: "text-ink hover:bg-subtle",
  danger: "border border-line-strong bg-surface text-danger shadow-xs hover:border-danger/40 hover:bg-danger-soft",
  dark: "bg-ink text-white shadow-xs hover:bg-ink/85",
};
const SIZES: Record<Size, string> = { sm: "min-h-8 gap-1.5 px-3 py-1 text-sm", md: "min-h-10 gap-2 px-4 py-2 text-sm", lg: "min-h-12 gap-2 px-5 py-3 text-base" };
const ICON_SIZES: Record<Size, string> = { sm: "size-8", md: "size-10", lg: "size-12" };
const TONES: Record<Tone, string> = {
  neutral: "bg-subtle text-muted", brand: "bg-brand-soft text-deep", success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning", danger: "bg-danger-soft text-danger", info: "bg-info-soft text-info",
};
const ALERTS = {
  danger: "border-danger/20 bg-danger-soft text-danger", warning: "border-warning/20 bg-warning-soft text-warning",
  success: "border-success/20 bg-success-soft text-success", info: "border-info/20 bg-info-soft text-info",
};
const ALERT_ICONS = { danger: CircleExclamationPoint, warning: TriangleExclamationPoint, success: CircleCheck, info: Info };
