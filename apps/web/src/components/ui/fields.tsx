import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';

const BASE = 't-hover w-full rounded-sm border bg-[#171717] px-3 text-sm text-fg placeholder:text-fg-3 hover:border-[#4a4a4a] disabled:opacity-50';

export function Field({ label, error, hint, children, htmlFor }: {
  label: string; error?: string; hint?: string; htmlFor: string; children: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-fg-2">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-fg-3">{hint}</p>}
      {error && <p id={`${htmlFor}-error`} role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> { label: string; error?: string; hint?: string }

export const TextInput = forwardRef<HTMLInputElement, InputProps>(function TextInput({ label, error, hint, id, className = '', ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={fid}>
      <input
        ref={ref} id={fid} aria-invalid={error ? true : undefined} aria-describedby={error ? `${fid}-error` : undefined}
        className={`${BASE} h-10 ${error ? 'border-danger' : 'border-line-strong'} ${className}`} {...rest}
      />
    </Field>
  );
});

interface AreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> { label: string; error?: string }
export const TextArea = forwardRef<HTMLTextAreaElement, AreaProps>(function TextArea({ label, error, id, className = '', ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Field label={label} error={error} htmlFor={fid}>
      <textarea
        ref={ref} id={fid} aria-invalid={error ? true : undefined} aria-describedby={error ? `${fid}-error` : undefined}
        className={`${BASE} min-h-24 resize-y py-2 ${error ? 'border-danger' : 'border-line-strong'} ${className}`} {...rest}
      />
    </Field>
  );
});

export function SearchInput({ value, onChange, placeholder = 'Search tasks…', label = 'Search tasks' }: {
  value: string; onChange: (v: string) => void; placeholder?: string; label?: string;
}) {
  return (
    <input
      type="search" aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)}
      className="t-hover h-8 w-full min-w-36 rounded-sm border border-line bg-raised px-3 text-xs text-fg placeholder:text-fg-3 hover:border-line-strong"
    />
  );
}
