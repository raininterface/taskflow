import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';

const BASE = 't-hover w-full rounded-sm border bg-canvas px-3 text-sm text-fg placeholder:text-fg-3 hover:border-white/20 disabled:opacity-50 focus-visible:border-fg-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/[0.07]';

export function Field({ label, error, hint, children, htmlFor }: {
  label: string; error?: string; hint?: string; htmlFor: string; children: ReactNode;
}) {
  // One line is always reserved under the control for its hint or error, so a validation message appearing or
  // clearing never changes the form's height (centred forms and modals would otherwise move every field).
  return (
    <div className="mb-1.5 flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-fg-2">{label}</label>
      {children}
      <div className="min-h-4 text-xs leading-4">
        {hint && !error && <p className="text-fg-3">{hint}</p>}
        {error && <p id={`${htmlFor}-error`} role="alert" className="text-danger">{error}</p>}
      </div>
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
      className="t-hover h-8 w-full min-w-36 rounded-sm border border-line-strong bg-canvas px-3 text-[13px] text-fg placeholder:text-fg-3 hover:border-white/20 focus-visible:border-fg-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/[0.07] max-md:h-10"
    />
  );
}
