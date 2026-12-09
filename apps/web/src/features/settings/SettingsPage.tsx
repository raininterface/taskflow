import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { emailSchema, nameSchema } from '@taskflow/shared';
import { Button } from '../../components/ui/button.tsx';
import { TextInput } from '../../components/ui/fields.tsx';
import { NativeSelect } from '../../components/ui/select.tsx';
import { Avatar, useToast } from '../../components/ui/feedback.tsx';
import { ApiError, errorMessage } from '../../lib/api.ts';
import { usePrefs } from '../../lib/prefs.ts';
import type { View } from '../../lib/prefs.ts';
import { useLogout, useMe, useUpdateProfile } from '../../lib/queries.ts';

const schema = z.object({ name: nameSchema, email: emailSchema });
type Values = z.input<typeof schema>;

export function SettingsPage() {
  const me = useMe().data!;
  const update = useUpdateProfile();
  const logout = useLogout();
  const toast = useToast();
  const nav = useNavigate();
  const [prefs, setPrefs] = usePrefs();
  const { register, handleSubmit, setError, formState: { errors, isDirty }, reset } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: me.name, email: me.email } });
  const onSubmit = handleSubmit((v) => update.mutate(v, {
    onSuccess: (u) => { toast.success('Profile updated'); reset({ name: u.name, email: u.email }); },
    onError: (e) => { if (e instanceof ApiError && e.fieldErrors?.email) setError('email', { message: e.fieldErrors.email[0] }); else toast.error(errorMessage(e)); },
  }));
  return (
    <div>
      <div className="mb-6"><h1 className="text-2xl font-semibold leading-tight tracking-tight">Settings</h1><p className="mt-1 text-[13px] text-fg-2">Your profile, and how TaskFlow behaves on this device.</p></div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
      <section aria-label="Profile" className="rounded-lg border border-line bg-white/[0.015] p-6 max-md:p-4">
        <div className="mb-5 flex items-center gap-2.5"><Avatar name={me.name} size={28} /><strong className="font-medium">Profile</strong></div>
        <form onSubmit={onSubmit} noValidate>
          <TextInput label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
          <TextInput label="Email address" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
          <Button type="submit" variant="primary" loading={update.isPending} disabled={!isDirty}>Save changes</Button>
        </form>
      </section>
      <section aria-label="Preferences" className="rounded-lg border border-line bg-white/[0.015] p-6 max-md:p-4">
        <strong className="mb-4 block font-medium">Preferences</strong>
        <div className="grid grid-cols-2 gap-x-3 max-sm:grid-cols-1">
          <NativeSelect label="Sidebar" value={prefs.sidebarOpen ? 'shown' : 'hidden'} onChange={(e) => setPrefs({ sidebarOpen: e.target.value === 'shown' })}>
            <option value="shown">Shown</option><option value="hidden">Hidden</option>
          </NativeSelect>
          <NativeSelect label="Default task view" value={prefs.defaultView} onChange={(e) => setPrefs({ defaultView: e.target.value as View })}>
            <option value="list">List</option><option value="board">Board</option>
          </NativeSelect>
        </div>
        <div className="mt-4 border-t border-line pt-4"><Button onClick={() => logout.mutate(undefined, { onSettled: () => nav('/sign-in', { replace: true }) })}><LogOut size={15} aria-hidden="true" />Sign out</Button></div>
      </section>
      </div>
    </div>
  );
}
