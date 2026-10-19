"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  customerRecoveryAction,
  customerRegisterAction,
  customerSignInAction,
  customerUpdatePasswordAction,
  type CustomerAuthState,
} from "@/app/account/actions";

function Feedback({ state }: { state: CustomerAuthState }) {
  return state.error ? <p className="error" role="alert">{state.error}</p> : state.message ? <p className="notice" role="status">{state.message}</p> : null;
}

function PasswordField({
  id,
  label,
  name,
  autoComplete,
  minLength,
  maxLength,
}: {
  id: string;
  label: string;
  name: string;
  autoComplete: string;
  minLength?: number;
  maxLength: number;
}) {
  const [visible, setVisible] = useState(false);
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className="password-input-wrap">
      <input id={id} name={name} type={visible ? "text" : "password"} autoComplete={autoComplete} required minLength={minLength} maxLength={maxLength} />
      <button
        type="button"
        className="password-visibility"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  </div>;
}

export function CustomerSignInForm() {
  const [state, action, pending] = useActionState<CustomerAuthState, FormData>(customerSignInAction, {});
  return <form action={action} className="form">
    <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
    <PasswordField id="customer-sign-in-password" label="Password" name="password" autoComplete="current-password" maxLength={128} />
    <Feedback state={state} />
    <button className="btn btn-primary btn-block" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    <p className="small muted"><Link href="/account/recover">Forgot your password?</Link></p>
  </form>;
}

export function CustomerRegisterForm() {
  const [state, action, pending] = useActionState<CustomerAuthState, FormData>(customerRegisterAction, {});
  return <form action={action} className="form">
    <label className="field"><span>Full name</span><input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
    <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
    <PasswordField id="customer-register-password" label="Password" name="password" autoComplete="new-password" minLength={10} maxLength={128} />
    <small className="muted">Use at least 10 characters.</small>
    <Feedback state={state} />
    <button className="btn btn-primary btn-block" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
  </form>;
}

export function CustomerRecoveryForm() {
  const [state, action, pending] = useActionState<CustomerAuthState, FormData>(customerRecoveryAction, {});
  return <form action={action} className="form">
    <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
    <Feedback state={state} />
    <button className="btn btn-primary btn-block" disabled={pending}>{pending ? "Sending…" : "Send recovery link"}</button>
  </form>;
}

export function CustomerUpdatePasswordForm() {
  const [state, action, pending] = useActionState<CustomerAuthState, FormData>(customerUpdatePasswordAction, {});
  return <form action={action} className="form">
    <PasswordField id="customer-new-password" label="New password" name="password" autoComplete="new-password" minLength={10} maxLength={128} />
    <PasswordField id="customer-confirm-password" label="Confirm password" name="confirmation" autoComplete="new-password" minLength={10} maxLength={128} />
    <Feedback state={state} />
    <button className="btn btn-primary btn-block" disabled={pending}>{pending ? "Updating…" : "Update password"}</button>
  </form>;
}
