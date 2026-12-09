import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { emailSchema, loginSchema, passwordSchema, registerSchema, nameSchema } from '@taskflow/shared';
import { PixelMark } from '../../components/pixel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { TextInput } from '../../components/ui/fields.tsx';
import { ApiError, errorMessage } from '../../lib/api.ts';
import { useLogin, useRegister } from '../../lib/queries.ts';
import { useState } from 'react';

function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <main className="grid h-full place-items-center bg-canvas p-1.5">
      <div className="grid h-full w-full place-items-center rounded-[9px] border border-line bg-[#101010] px-4">
        <div className="w-full max-w-[380px]">
          <div className="flex items-center gap-2.5"><PixelMark pattern="logo" size={30} /><span className="text-[19px] font-semibold">TaskFlow</span></div>
          <h1 className="mb-1.5 mt-6 text-[25px] font-semibold leading-tight tracking-tight">{title}</h1>
          <p className="mb-7 text-fg-2">{subtitle}</p>
          {children}
          <p className="mt-4 text-center text-xs text-fg-2">{footer}</p>
        </div>
      </div>
    </main>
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
    <AuthLayout title="Welcome back." subtitle="Sign in to your workspace." footer={<>Don&apos;t have an account? <Link to="/sign-up" className="text-fg underline underline-offset-2">Create an account</Link></>}>
      <form onSubmit={onSubmit} noValidate>
        <TextInput label="Email address" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
        <TextInput label="Password" type="password" autoComplete="current-password" placeholder="Enter your password" error={errors.password?.message} {...register('password')} />
        {formError && <p role="alert" className="mb-3 rounded-sm border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">{formError}</p>}
        <Button type="submit" variant="primary" loading={login.isPending} className="h-10 w-full">Sign in</Button>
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
    <AuthLayout title="Create your account." subtitle="Start organizing your team's work." footer={<>Already have an account? <Link to="/sign-in" className="text-fg underline underline-offset-2">Sign in</Link></>}>
      <form onSubmit={onSubmit} noValidate>
        <TextInput label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
        <TextInput label="Email address" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
        <TextInput label="Password" type="password" autoComplete="new-password" hint="At least 12 characters." error={errors.password?.message} {...register('password')} />
        {formError && !Object.keys(errors).length && <p role="alert" className="mb-3 rounded-sm border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">{formError}</p>}
        <Button type="submit" variant="primary" loading={signup.isPending} className="h-10 w-full">Create account</Button>
      </form>
    </AuthLayout>
  );
}
