import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { emailSchema, loginSchema, passwordSchema, registerSchema, nameSchema } from '@taskflow/shared';
import type { Status } from '@taskflow/shared';
import { Brand, StatusIcon } from '../../components/pixel.tsx';
import { Avatar } from '../../components/ui/feedback.tsx';
import { Button } from '../../components/ui/button.tsx';
import { TextInput } from '../../components/ui/fields.tsx';
import { ApiError, errorMessage } from '../../lib/api.ts';
import { useLogin, useRegister } from '../../lib/queries.ts';
import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

const PREVIEW: { status: Status; cards: { title: string; who: string; due: string; late?: boolean }[] }[] = [
  { status: 'TODO', cards: [{ title: 'Write release notes', who: 'Bo Chen', due: 'Fri' }, { title: 'Book user interviews', who: 'Ana Lima', due: 'Mon' }] },
  { status: 'IN_PROGRESS', cards: [{ title: 'Fix sign-up email', who: 'Sam Ortiz', due: 'Yesterday', late: true }, { title: 'New pricing page', who: 'Ana Lima', due: 'Today' }] },
  { status: 'DONE', cards: [{ title: 'Ship onboarding', who: 'Bo Chen', due: 'Tue' }] },
];

/** Decorative miniature of the board: shows at a glance what TaskFlow is for. Hidden from assistive tech. */
function BoardPreview() {
  return (
    <div aria-hidden="true" className="grid w-full max-w-[560px] select-none grid-cols-3 gap-3">
      {PREVIEW.map((col) => (
        <div key={col.status} className="flex flex-col gap-2 rounded-md border border-line bg-canvas/60 p-2">
          <div className="flex items-center gap-2 px-1 py-0.5 text-xs text-fg-2"><StatusIcon status={col.status} size={12} withLabel /></div>
          {col.cards.map((c) => (
            <div key={c.title} className="flex flex-col gap-2.5 rounded-sm border border-line bg-raised p-2.5">
              <span className="text-[12px] font-medium leading-snug text-fg">{c.title}</span>
              <span className="flex items-center justify-between text-[11px]">
                <span className={c.late ? 'text-danger' : 'text-fg-2'}>{c.due}</span>
                <Avatar name={c.who} size={18} />
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="grid h-full bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="flex min-h-0 flex-col overflow-y-auto px-6 py-8 scroll-thin">
        <Brand size={26} />
        <div className="m-auto w-full max-w-[360px] py-10">
          <p className="mb-6 text-[13px] font-medium text-accent">Plan, assign and ship work together.</p>
          <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{title}</h1>
          <p className="mb-8 mt-1.5 text-fg-2">{subtitle}</p>
          {children}
          <p className="mt-4 text-center text-[13px] text-fg-2">{footer}</p>
        </div>
      </main>
      <div className="hidden p-2 pl-0 lg:block">
        <div className="flex h-full flex-col justify-center gap-10 rounded-lg border border-line bg-surface px-12">
          <div className="max-w-[440px]">
            <p className="text-xl font-semibold leading-snug tracking-tight">One shared board for your team.</p>
            <p className="mt-2 text-[13px] text-fg-2">See what to do, who does it and by when. Move tasks from To do to Done, and catch what is overdue before it slips.</p>
          </div>
          <BoardPreview />
        </div>
      </div>
    </div>
  );
}

/**
 * Server answer to a submit (wrong password, rate limit). It arrives after the request, so it gets a reserved line
 * under the submit button: nothing above it moves and the centred form keeps its height.
 */
function FormError({ message }: { message: string | null }) {
  return (
    <div className="mt-3 flex min-h-5 items-start justify-center text-center text-[13px] leading-5">
      {message && <p role="alert" className="flex items-start gap-1.5 text-danger"><AlertTriangle size={14} className="mt-[3px] shrink-0" aria-hidden="true" />{message}</p>}
    </div>
  );
}

const loginForm = loginSchema;
type LoginValues = z.input<typeof loginForm>;

export function SignIn() {
  const { register, handleSubmit, formState: { errors } } = useForm<LoginValues>({ resolver: zodResolver(loginForm) });
  const login = useLogin();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const [formError, setFormError] = useState<string | null>(null);
  const onSubmit = handleSubmit((v) => {
    setFormError(null);
    login.mutate(v, { onSuccess: () => nav(from, { replace: true }), onError: (e) => setFormError(errorMessage(e)) });
  });
  return (
    <AuthLayout title="Sign in" subtitle="Welcome back. Pick up where your team left off." footer={<>Don&apos;t have an account? <Link to="/sign-up" className="text-fg underline decoration-fg-3 underline-offset-4 hover:decoration-fg">Create an account</Link></>}>
      <form onSubmit={onSubmit} noValidate>
        <TextInput label="Email address" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
        <TextInput label="Password" type="password" autoComplete="current-password" placeholder="Enter your password" error={errors.password?.message} {...register('password')} />
        <Button type="submit" variant="primary" loading={login.isPending} className="mt-2 h-10 w-full">Sign in</Button>
        <FormError message={formError} />
      </form>
    </AuthLayout>
  );
}

const signUpForm = z.object({ name: nameSchema, email: emailSchema, password: passwordSchema });
type SignUpValues = z.input<typeof signUpForm>;

export function SignUp() {
  const { register, handleSubmit, setError, formState: { errors } } = useForm<SignUpValues>({ resolver: zodResolver(signUpForm) });
  const signup = useRegister();
  const nav = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const onSubmit = handleSubmit((v) => {
    setFormError(null);
    signup.mutate(registerSchema.parse(v), {
      onSuccess: () => nav('/', { replace: true }),
      onError: (e) => {
        if (e instanceof ApiError && e.fieldErrors) {
          for (const [k, msgs] of Object.entries(e.fieldErrors)) if (k in v) setError(k as keyof SignUpValues, { message: msgs[0] });
        }
        setFormError(errorMessage(e));
      },
    });
  });
  return (
    <AuthLayout title="Create your account" subtitle="Set up a board, invite your team, and start assigning work." footer={<>Already have an account? <Link to="/sign-in" className="text-fg underline decoration-fg-3 underline-offset-4 hover:decoration-fg">Sign in</Link></>}>
      <form onSubmit={onSubmit} noValidate>
        <TextInput label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
        <TextInput label="Email address" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
        <TextInput label="Password" type="password" autoComplete="new-password" hint="At least 12 characters." error={errors.password?.message} {...register('password')} />
        <Button type="submit" variant="primary" loading={signup.isPending} className="mt-2 h-10 w-full">Create account</Button>
        <FormError message={Object.keys(errors).length ? null : formError} />
      </form>
    </AuthLayout>
  );
}
