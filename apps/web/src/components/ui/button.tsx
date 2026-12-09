import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Loader2 } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive';
const VARIANT: Record<Variant, string> = {
  primary: 'bg-fg text-surface border-fg font-semibold hover:bg-white',
  secondary: 'bg-raised text-fg border-line-strong hover:bg-hover',
  ghost: 'bg-transparent text-fg-2 border-transparent hover:bg-hover hover:text-fg',
  destructive: 'bg-danger/10 text-danger border-danger/40 hover:bg-danger/20',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  size?: 'sm' | 'md';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', loading, size = 'md', className = '', children, disabled, type = 'button', ...rest }, ref,
) {
  const pad = size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-[13px]';
  return (
    <button
      ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined}
      className={`t-hover t-press inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-sm border ${pad} disabled:opacity-50 ${VARIANT[variant]} ${className}`}
      {...rest}
    >
      {loading && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
});

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  label: string;
  children: ReactNode;
  variant?: Variant;
}

/** Icon-only button: accessible name + tooltip. 36px target (44px on touch). */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, children, variant = 'ghost', className = '', type = 'button', ...rest }, ref,
) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          ref={ref} type={type} aria-label={label}
          className={`t-hover t-press inline-flex size-9 items-center justify-center rounded-sm border max-md:size-11 ${VARIANT[variant]} disabled:opacity-50 ${className}`}
          {...rest}
        >
          {children}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content sideOffset={6} className="menu-anim z-[70] rounded-xs border border-line-strong bg-raised px-2 py-1 text-xs text-fg shadow-lg">
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
});
