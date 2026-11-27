import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'dark' | 'outline' | 'ghost' | 'light' | 'danger';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-2 shadow-[0_10px_30px_-10px_rgba(109,91,255,.8)]',
  dark: 'bg-ink text-white hover:bg-ink-3',
  outline: 'border border-black/10 bg-white text-ink hover:bg-black/[0.03]',
  ghost: 'text-ink hover:bg-black/5',
  light: 'bg-white text-ink hover:bg-white/90',
  danger: 'border border-rose-200 bg-white text-rose-600 hover:bg-rose-50',
};
const SIZES = { sm: 'h-9 px-3 text-sm rounded-xl', md: 'h-11 px-4 text-[15px] rounded-xl', lg: 'h-14 px-6 text-base rounded-2xl' };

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
      'h-12 w-full rounded-xl border border-black/10 bg-white px-4 text-base outline-none transition placeholder:text-neutral-400 focus:border-brand focus:ring-4 focus:ring-brand/15 sm:text-[15px]',
      className,
    )}
    {...rest}
  />
));
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...rest }, ref) => (
  <textarea
    ref={ref}
    className={cn('w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-base outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15 sm:text-[15px]', className)}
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
  return <div className={cn('rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.04)] sm:p-6', className)}>{children}</div>;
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
    <div className={cn('flex rounded-xl bg-black/[0.05] p-1', className)}>
      {options.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          aria-label={o.aria}
          onClick={() => onChange(o.id)}
          className={cn('flex h-9 flex-1 items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors', value === o.id ? 'bg-white shadow' : 'text-neutral-500 hover:text-ink')}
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
    brand: 'bg-brand-soft text-brand',
  }[tone];
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', t)}>{children}</span>;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-6 w-6 animate-spin text-neutral-400', className)} />;
}

export function Logo({ dark, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight', dark ? 'text-white' : 'text-ink', className)}>
      <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white">
        <span className="text-[13px] font-bold">TM</span>
        <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-lime ring-2 ring-white" />
      </span>
      Loyalty
    </span>
  );
}
