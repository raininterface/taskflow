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
    <div className="max-w-[620px]">
      <div className="mb-5"><h1 className="text-2xl font-semibold leading-tight tracking-tight">Settings</h1><p className="text-xs text-fg-2">Your profile and local preferences</p></div>
      <section aria-label="Profile" className="mb-4 rounded-md border border-line bg-[#151515] p-5">
        <div className="mb-5 flex items-center gap-2.5"><Avatar name={me.name} size={28} /><strong className="font-medium">Profile</strong></div>
        <form onSubmit={onSubmit} noValidate>
          <TextInput label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
          <TextInput label="Email address" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
          <Button type="submit" variant="primary" loading={update.isPending} disabled={!isDirty}>Save changes</Button>
        </form>
      </section>
      <section aria-label="Preferences" className="rounded-md border border-line bg-[#151515] p-5">
        <strong className="mb-4 block font-medium">Preferences</strong>
        <div className="grid grid-cols-2 gap-x-3 max-sm:grid-cols-1">
          <NativeSelect label="Navigation rail" value={prefs.railExpanded ? 'expanded' : 'compact'} onChange={(e) => setPrefs({ railExpanded: e.target.value === 'expanded' })}>
            <option value="compact">Compact</option><option value="expanded">Expanded</option>
          </NativeSelect>
          <NativeSelect label="Default task view" value={prefs.defaultView} onChange={(e) => setPrefs({ defaultView: e.target.value as View })}>
            <option value="list">List</option><option value="board">Board</option>
          </NativeSelect>
        </div>
        <Button className="mt-2" onClick={() => logout.mutate(undefined, { onSettled: () => nav('/sign-in', { replace: true }) })}><LogOut size={15} aria-hidden="true" />Sign out</Button>
      </section>
    </div>
  );
}
