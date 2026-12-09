import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, CircleCheck, X } from 'lucide-react';
import { Button } from './button.tsx';
import { PixelMark } from '../pixel.tsx';
import type { PatternName } from '../pixel.tsx';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-sm bg-selected/70 ${className}`} />;
}

export function EmptyState({ pattern = 'logo', title, description, action }: {
  pattern?: PatternName; title: string; description?: string; action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center" data-testid="empty-state">
      <PixelMark pattern={pattern} size={40} color="var(--color-fg-3)" showInactive />
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {description && <p className="max-w-sm text-[13px] text-fg-2">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong.', onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <AlertTriangle size={24} className="text-danger" aria-hidden="true" />
      <p className="text-[13px] text-fg-2">{message}</p>
      {onRetry && <Button onClick={onRetry}>Retry</Button>}
    </div>
  );
}

interface Toast { id: number; kind: 'success' | 'error'; message: string }
interface ToastApi { success: (m: string) => void; error: (m: string) => void }
const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast['kind'], message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, kind, message }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 7000 : 4000);
  }, []);
  const api = useMemo<ToastApi>(() => ({ success: (m) => push('success', m), error: (m) => push('error', m) }), [push]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-80 max-w-[calc(100vw-32px)] flex-col gap-2 max-md:bottom-20">
        {toasts.map((t) => (
          <div key={t.id} className="menu-anim pointer-events-auto flex items-start gap-2 rounded-md border border-line-strong bg-raised px-3 py-2.5 text-[13px] shadow-xl" data-testid={`toast-${t.kind}`}>
            {t.kind === 'success' ? <CircleCheck size={16} className="mt-0.5 text-st-done" aria-hidden="true" /> : <AlertTriangle size={16} className="mt-0.5 text-danger" aria-hidden="true" />}
            <span className="flex-1">{t.message}</span>
            <button aria-label="Dismiss notification" className="text-fg-3 hover:text-fg" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}><X size={14} /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const c = useContext(ToastContext);
  if (!c) throw new Error('ToastProvider missing');
  return c;
}

const AVATAR_TONES = ['#3e454f', '#435348', '#514052', '#4d4a3a', '#3b4c52'];
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1]![0]! : '')).toUpperCase();
}
export function Avatar({ name, size = 23 }: { name: string; size?: number }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <span
      role="img" aria-label={name} title={name}
      className="inline-grid shrink-0 place-items-center rounded-full font-semibold text-[#e4e6ed]"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42), background: AVATAR_TONES[h % AVATAR_TONES.length] }}
    >
      {initials(name)}
    </span>
  );
}
