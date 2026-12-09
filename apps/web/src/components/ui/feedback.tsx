import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, CircleCheck, X } from 'lucide-react';
import { Button } from './button.tsx';
import { LOGO_CELLS } from '../pixel.tsx';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-sm bg-white/[0.06] motion-reduce:animate-none ${className}`} />;
}

/** Outline version of the logo cells, used as the neutral illustration of empty states. */
function EmptyGlyph() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true" className="text-fg-3">
      <rect x="0.5" y="0.5" width="23" height="23" rx="6" fill="none" stroke="currentColor" strokeOpacity="0.35" />
      {LOGO_CELLS.map((c) => <rect key={c.x} x={c.x + 0.5} y={c.y + 0.5} width="5" height="5" rx="1.25" fill="none" stroke="currentColor" strokeOpacity={c.opacity} />)}
    </svg>
  );
}

export function EmptyState({ icon, title, description, action, compact }: {
  icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode; compact?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center gap-3 px-6 text-center ${compact ? 'py-8' : 'py-14'}`} data-testid="empty-state">
      {icon ?? <EmptyGlyph />}
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {description && <p className="max-w-sm text-[13px] text-fg-2 text-pretty">{description}</p>}
      {action && <div className="mt-1">{action}</div>}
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
      <div aria-live="polite" role="status" className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-80 max-w-[calc(100vw-32px)] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className="toast pointer-events-auto flex items-start gap-2.5 rounded-md border border-line-strong bg-float px-3 py-2.5 text-[13px] shadow-float" data-testid={`toast-${t.kind}`}>
            {t.kind === 'success' ? <CircleCheck size={16} className="mt-0.5 shrink-0 text-st-done" aria-hidden="true" /> : <AlertTriangle size={16} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />}
            <span className="flex-1 break-words">{t.message}</span>
            <button aria-label="Dismiss notification" className="t-hover -m-1 grid size-6 place-items-center rounded-xs text-fg-3 hover:bg-hover hover:text-fg" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}><X size={14} /></button>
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

/** Muted, distinct avatar tones; initials stay >= 4.5:1. */
const AVATAR_TONES = ['#33395e', '#2f4a3c', '#4d3552', '#4f4430', '#2e4752', '#4e3434'];
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1]![0]! : '')).toUpperCase();
}
export function Avatar({ name, size = 22 }: { name: string; size?: number }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <span
      role="img" aria-label={name} title={name}
      className="inline-grid shrink-0 select-none place-items-center rounded-full font-semibold text-[#ececee]"
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.4)), background: AVATAR_TONES[h % AVATAR_TONES.length] }}
    >
      {initials(name)}
    </span>
  );
}
