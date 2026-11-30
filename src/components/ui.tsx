import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'dark' | 'outline' | 'ghost' | 'light' | 'danger';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-2 shadow-glow',
  dark: 'bg-brand-deep text-white hover:bg-brand-deeper',
  outline: 'border border-brand-deep/15 bg-white text-ink hover:border-brand-deep/30 hover:bg-mint-2',
  ghost: 'text-ink hover:bg-brand-deep/[0.06]',
  light: 'bg-white text-brand-deep hover:bg-mint',
  danger: 'border border-rose-200 bg-white text-rose-600 hover:bg-rose-50',
};
const SIZES = { sm: 'h-9 px-4 text-sm rounded-full', md: 'h-11 px-5 text-[15px] rounded-full', lg: 'h-14 px-7 text-base rounded-full' };

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof SIZES; loading?: boolean; icon?: ReactNode }
>(({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...rest }, ref) => (
  <button
    ref={ref}
    disabled={disabled || loading}
    className={cn(
      'inline-flex select-none items-center justify-center gap-2 font-semibold transition-all active:scale-[.98] disabled:pointer-events-none disabled:opacity-50',
      VARIANTS[variant],
      SIZES[size],
      className,
    )}
    {...rest}
  >
    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
    {children}
  </button>
));
Button.displayName = 'Button';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...rest }, ref) => (
  <input
    ref={ref}
    className={cn(
      'h-12 w-full rounded-2xl border border-brand-deep/15 bg-white px-4 text-base font-medium outline-none transition placeholder:font-normal placeholder:text-neutral-400 focus:border-brand focus:ring-4 focus:ring-brand/15 sm:text-[15px]',
      className,
    )}
    {...rest}
  />
));
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...rest }, ref) => (
  <textarea
    ref={ref}
    className={cn('w-full rounded-2xl border border-brand-deep/15 bg-white px-4 py-3 text-base outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15 sm:text-[15px]', className)}
    {...rest}
  />
));
Textarea.displayName = 'Textarea';

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[13px] font-semibold text-neutral-700">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-neutral-500">{hint}</span> : null}
    </label>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-[28px] border border-brand-deep/[0.07] bg-white p-5 shadow-soft sm:p-6', className)}>{children}</div>;
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: { id: T; label: ReactNode; aria?: string }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn('flex rounded-full bg-mint p-1', className)}>
      {options.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          aria-label={o.aria}
          onClick={() => onChange(o.id)}
          className={cn('flex h-9 flex-1 items-center justify-center rounded-full px-2 text-sm font-semibold transition-colors', value === o.id ? 'bg-white text-brand-deep shadow' : 'text-neutral-500 hover:text-ink')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Pill({ tone = 'muted', children }: { tone?: 'good' | 'warn' | 'muted' | 'brand'; children: ReactNode }) {
  const t = {
    good: 'bg-emerald-100 text-emerald-800',
    warn: 'bg-amber-100 text-amber-800',
    muted: 'bg-black/5 text-neutral-600',
    brand: 'bg-brand-soft text-brand-deep',
  }[tone];
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', t)}>{children}</span>;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-6 w-6 animate-spin text-neutral-400', className)} />;
}

/** Text Management's two speech bubbles. */
export function TmMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 56" className={className} aria-hidden>
      <rect x="22" y="18" width="38" height="28" rx="8" fill="#34722C" />
      <path d="M50 45l7 9-16-9z" fill="#34722C" />
      <rect x="34" y="27" width="18" height="4" rx="2" fill="#fff" opacity=".9" />
      <rect x="40" y="35" width="12" height="4" rx="2" fill="#fff" opacity=".9" />
      <rect x="2" y="4" width="40" height="28" rx="8" fill="#53B749" />
      <path d="M10 31l-4 10 14-10z" fill="#53B749" />
      <rect x="9" y="12" width="21" height="4" rx="2" fill="#fff" />
      <rect x="9" y="20" width="13" height="4" rx="2" fill="#fff" />
    </svg>
  );
}

export function Logo({ dark, className, product = true }: { dark?: boolean; className?: string; product?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <TmMark className="h-9 w-10" />
      <span className="flex flex-col leading-[0.95]">
        <span className={cn('text-[15px] font-extrabold tracking-tight', dark ? 'text-lime' : 'text-brand')}>Text</span>
        <span className={cn('text-[15px] font-extrabold tracking-tight', dark ? 'text-white' : 'text-brand-deep')}>Management</span>
      </span>
      {product ? (
        <span className={cn('ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', dark ? 'bg-white/10 text-lime' : 'bg-brand-soft text-brand-deep')}>Loyalty</span>
      ) : null}
    </span>
  );
}
