import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { emailSchema, loginSchema, passwordSchema, registerSchema, nameSchema } from '@taskflow/shared';
import { Brand } from '../../components/pixel.tsx';
import { AppWindow, AsciiFlower } from './AuthArt.tsx';
import { Button } from '../../components/ui/button.tsx';
import { TextInput } from '../../components/ui/fields.tsx';
import { ApiError, errorMessage } from '../../lib/api.ts';
import { useLogin, useRegister } from '../../lib/queries.ts';
import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="grid h-full bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <main className="relative flex min-h-0 flex-col overflow-y-auto px-6 py-8 scroll-thin">
        {/* Faint pixel grid, fading out towards the form. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgb(255_255_255/0.09)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_30%_0%,black,transparent_70%)]" />
        <Brand size={26} loop className="relative" />
        <div className="relative z-10 m-auto w-full max-w-[360px] py-10">
          <p className="mb-6 text-[13px] font-medium text-fg-2">Plan, assign and ship work together.</p>
          <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{title}</h1>
          <p className="mb-8 mt-1.5 text-fg-2">{subtitle}</p>
          {children}
          <p className="mt-4 text-center text-[13px] text-fg-2">{footer}</p>
        </div>
      </main>
      <div className="hidden p-2 pl-0 lg:block">
        <div className="relative h-full overflow-hidden rounded-xl border border-line bg-surface">
          <div className="absolute left-12 top-12 max-w-[380px]">
            <p className="text-xl font-semibold leading-snug tracking-tight">One shared board for your team.</p>
            <p className="mt-2 text-[13px] text-fg-2">See what to do, who does it and by when. Move tasks from Backlog to Done, and catch what is overdue before it slips.</p>
          </div>
          <AsciiFlower className="absolute -top-2 right-4 !text-[14px] !leading-[14px] opacity-80" />
          <div className="absolute left-12 top-[330px]"><AppWindow /></div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-surface to-transparent" />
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
