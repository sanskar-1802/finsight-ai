"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { EyeIcon, EyeSlashIcon, GoogleLogoIcon, PlayCircleIcon } from "@phosphor-icons/react";
import { demoAction, googleAction, loginAction, registerAction, type AuthFormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldError, Input, Label } from "@/components/ui/form";

function Submit({ children, pending: label }: { children: React.ReactNode; pending: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending} aria-busy={pending}>
      {pending ? label : children}
    </Button>
  );
}

function PasswordInput({ id, invalid, autoComplete }: { id: string; invalid: boolean; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        name="password"
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        required
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-error` : undefined}
        className="pr-12"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute top-1/2 right-1 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
      >
        {show ? <EyeSlashIcon size={18} aria-hidden="true" /> : <EyeIcon size={18} aria-hidden="true" />}
      </button>
    </div>
  );
}

function Divider() {
  return (
    <div className="my-5 flex items-center gap-3 text-[13px] text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      or
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

function AltSignIn({ google, callbackUrl }: { google: boolean; callbackUrl?: string }) {
  return (
    <div className="flex flex-col gap-2.5">
      {google ? (
        <form action={googleAction}>
          <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/dashboard"} />
          <Button type="submit" variant="outline" className="w-full">
            <GoogleLogoIcon size={18} aria-hidden="true" />
            Continue with Google
          </Button>
        </form>
      ) : null}
      <form action={demoAction}>
        <Button type="submit" variant="secondary" className="w-full">
          <PlayCircleIcon size={18} aria-hidden="true" />
          Explore the demo company
        </Button>
      </form>
    </div>
  );
}

export function LoginForm({ google, callbackUrl, notice }: { google: boolean; callbackUrl?: string; notice?: string }) {
  const [state, action] = useActionState<AuthFormState, FormData>(loginAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <>
      <h1 className="text-3xl font-bold">Welcome back</h1>
      <p className="mt-1.5 text-[15px] text-muted-foreground">Sign in to see your score and what to fix first.</p>
      {notice ? <p role="status" className="mt-4 rounded-lg bg-brand-soft p-3 text-sm">{notice}</p> : null}
      <form action={action} noValidate className="mt-6 flex flex-col gap-4">
        <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/dashboard"} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} aria-invalid={fe.email ? true : undefined} aria-describedby={fe.email ? "email-error" : undefined} />
          <FieldError id="email-error">{fe.email}</FieldError>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="rounded-sm text-sm font-semibold text-brand-ink hover:text-brand">Forgot password?</Link>
          </div>
          <PasswordInput id="password" invalid={Boolean(fe.password)} autoComplete="current-password" />
          <FieldError id="password-error">{fe.password}</FieldError>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox name="remember" defaultChecked />
          Remember me on this device
        </label>
        {state.error ? <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p> : null}
        <Submit pending="Signing in...">Sign in</Submit>
      </form>
      <Divider />
      <AltSignIn google={google} callbackUrl={callbackUrl} />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to FinSight AI? <Link href="/signup" className="rounded-sm font-semibold text-brand-ink hover:text-brand">Create an account</Link>
      </p>
    </>
  );
}

export function SignupForm({ google, persistent }: { google: boolean; persistent: boolean }) {
  const [state, action] = useActionState<AuthFormState, FormData>(registerAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <>
      <h1 className="text-3xl font-bold">Check my risk</h1>
      <p className="mt-1.5 text-[15px] text-muted-foreground">Create a free account. It takes a minute.</p>
      {!persistent ? (
        <p className="mt-4 rounded-lg bg-warning-bg p-3 text-sm">
          This server has no database connected, so new accounts are kept in memory and removed when it restarts.
        </p>
      ) : null}
      <form action={action} noValidate className="mt-6 flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" autoComplete="name" required defaultValue={state.values?.name} aria-invalid={fe.name ? true : undefined} aria-describedby={fe.name ? "name-error" : undefined} />
          <FieldError id="name-error">{fe.name}</FieldError>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} aria-invalid={fe.email ? true : undefined} aria-describedby={fe.email ? "email-error" : undefined} />
          <FieldError id="email-error">{fe.email}</FieldError>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput id="password" invalid={Boolean(fe.password)} autoComplete="new-password" />
          {fe.password ? <FieldError id="password-error">{fe.password}</FieldError> : <p className="text-[13px] text-muted-foreground">At least 8 characters, with a letter and a number.</p>}
        </div>
        {state.error ? <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p> : null}
        <Submit pending="Creating your account...">Create account</Submit>
      </form>
      <Divider />
      <AltSignIn google={google} />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account? <Link href="/login" className="rounded-sm font-semibold text-brand-ink hover:text-brand">Sign in</Link>
      </p>
    </>
  );
}
