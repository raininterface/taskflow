import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Loader2 } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive';
const VARIANT: Record<Variant, string> = {
  primary: 'bg-accent-solid text-canvas border-transparent font-medium hover:bg-accent-solid-hover',
  secondary: 'bg-raised text-fg border-line-strong hover:bg-float',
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
  const pad = size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-[13px] max-md:h-10';
  // Buttons that can load keep their label in place (transparent, still named) and lay the spinner over it,
  // so "Create task" -> spinner never changes the button's width or moves the buttons beside it.
  const canLoad = loading !== undefined;
  return (
    <button
      ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined}
      className={`t-press inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-sm border ${pad} disabled:opacity-50 ${VARIANT[variant]} ${canLoad ? 'relative' : ''} ${className}`}
      {...rest}
    >
      {canLoad ? (
        <>
          <span className={`inline-flex items-center justify-center gap-1.5 ${loading ? 'opacity-0' : ''}`}>{children}</span>
          {loading && <span className="absolute inset-0 grid place-items-center" aria-hidden="true"><Loader2 size={14} className="animate-spin" /></span>}
        </>
      ) : children}
    </button>
  );
});

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  label: string;
  children: ReactNode;
  variant?: Variant;
  /** Optional shortcut shown in the tooltip (e.g. "Ctrl B"). */
  shortcut?: string;
}

/** Icon-only button: accessible name + tooltip. 32px target on desktop, 44px on touch layouts. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, children, variant = 'ghost', className = '', type = 'button', shortcut, ...rest }, ref,
) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          ref={ref} type={type} aria-label={label}
          className={`t-press inline-flex size-8 shrink-0 select-none items-center justify-center rounded-sm border max-md:size-11 ${VARIANT[variant]} disabled:opacity-50 ${className}`}
          {...rest}
        >
          {children}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content sideOffset={6} className="tooltip-anim z-[70] flex items-center gap-2 rounded-sm border border-line-strong bg-float px-2 py-1 text-xs text-fg shadow-float">
          {label}
          {shortcut && <kbd className="font-sans text-[11px] text-fg-2">{shortcut}</kbd>}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
});
