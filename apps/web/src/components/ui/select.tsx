import { forwardRef, useId } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { Field } from './fields.tsx';

interface Props extends SelectHTMLAttributes<HTMLSelectElement> { label: string; error?: string }

/** Native select: fully keyboard/touch accessible and consistent with the design tokens. */
export const NativeSelect = forwardRef<HTMLSelectElement, Props>(function NativeSelect({ label, error, id, className = '', children, ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Field label={label} error={error} htmlFor={fid}>
      <div className="relative">
        <select
          ref={ref} id={fid} aria-invalid={error ? true : undefined}
          className={`t-hover h-10 w-full appearance-none rounded-sm border bg-[#171717] pl-3 pr-8 text-sm text-fg hover:border-[#4a4a4a] disabled:opacity-50 ${error ? 'border-danger' : 'border-line-strong'} ${className}`}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
      </div>
    </Field>
  );
});
