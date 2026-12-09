import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { Check, X } from 'lucide-react';
import { Button, IconButton } from './button.tsx';

export function Modal({ open, onOpenChange, title, description, children, width = 'max-w-md' }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: ReactNode; width?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-anim fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content
          className={`menu-anim fixed left-1/2 top-1/2 z-50 max-h-[92dvh] w-[calc(100vw-24px)] ${width} -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-lg border border-line-strong bg-surface p-5 shadow-2xl`}
          aria-describedby={description ? undefined : undefined}
        >
          <div className="mb-4 flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="text-[15px] font-semibold">{title}</Dialog.Title>
              {description ? <Dialog.Description className="mt-1 text-xs text-fg-2">{description}</Dialog.Description> : <Dialog.Description className="sr-only">{title}</Dialog.Description>}
            </div>
            <Dialog.Close asChild><IconButton label="Close dialog"><X size={16} /></IconButton></Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Destructive confirmation naming the entity. Closes only via explicit choice. */
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm, loading }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description: ReactNode;
  confirmLabel: string; onConfirm: () => void; loading?: boolean;
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="overlay-anim fixed inset-0 z-[60] bg-black/60" />
        <AlertDialog.Content className="menu-anim fixed left-1/2 top-1/2 z-[60] w-[calc(100vw-24px)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line-strong bg-surface p-5 shadow-2xl">
          <AlertDialog.Title className="text-[15px] font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-[13px] text-fg-2">{description}</AlertDialog.Description>
          <div className="mt-5 flex justify-end gap-2">
            <AlertDialog.Cancel asChild><Button>Cancel</Button></AlertDialog.Cancel>
            <Button variant="destructive" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export interface Choice<T extends string> { value: T; label: ReactNode; text: string }

const ITEM = 'flex cursor-default items-center gap-2 rounded-xs px-2 py-1.5 text-[13px] text-fg outline-none data-[highlighted]:bg-selected data-[disabled]:opacity-50';
const CONTENT = 'menu-anim z-[70] min-w-44 rounded-md border border-line-strong bg-raised p-1 shadow-xl';

/** Single-choice menu (keyboard + touch accessible); used for status, priority, assignee and view pickers. */
export function ChoiceMenu<T extends string>({ trigger, choices, value, onChange, label, disabled }: {
  trigger: ReactNode; choices: Choice<T>[]; value: T | null; onChange: (v: T) => void; label: string; disabled?: boolean;
}) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild disabled={disabled}>{trigger}</Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="start" sideOffset={4} aria-label={label} className={CONTENT}>
          <Dropdown.RadioGroup value={value ?? ''} onValueChange={(v) => onChange(v as T)}>
            {choices.map((c) => (
              <Dropdown.RadioItem key={c.value} value={c.value} className={ITEM} aria-label={c.text}>
                <span className="flex flex-1 items-center gap-2">{c.label}</span>
                <Dropdown.ItemIndicator><Check size={14} /></Dropdown.ItemIndicator>
              </Dropdown.RadioItem>
            ))}
          </Dropdown.RadioGroup>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

export interface ActionItem { label: string; icon?: ReactNode; onSelect: () => void; danger?: boolean; disabled?: boolean }

export function ActionMenu({ trigger, items, label }: { trigger: ReactNode; items: ActionItem[]; label: string }) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>{trigger}</Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="end" sideOffset={4} aria-label={label} className={CONTENT}>
          {items.map((i) => (
            <Dropdown.Item key={i.label} onSelect={i.onSelect} disabled={i.disabled} className={`${ITEM} ${i.danger ? 'text-danger' : ''}`}>
              {i.icon}{i.label}
            </Dropdown.Item>
          ))}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
