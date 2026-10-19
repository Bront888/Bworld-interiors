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

export function CustomerRegisterForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState<CustomerAuthState, FormData>(customerRegisterAction, {});
  const [phone, setPhone] = useState("");
  if (state.message) {
    return <div className="account-register-confirmation" role="status" aria-live="polite">
      <p className="eyebrow">One more step</p>
      <h1 className="display">Check your email</h1>
      <p className="muted">If registration succeeds, we’ve sent a confirmation link. Check your Gmail or email inbox, including the spam folder, and follow the link to confirm your account.</p>
      <Link href="/account/login" className="btn btn-primary btn-block">Go to sign in</Link>
      <Link href="/shop" className="btn btn-ghost btn-block">Continue shopping as a guest</Link>
    </div>;
  }

  return <form action={action} className="form">
    <p className="eyebrow">A more personal shopping experience</p>
    <h1 className="display">Create your account</h1>
    <p className="muted">Verify your email to sign in and see future orders placed while signed in. Guest checkout remains available.</p>
    {!configured && <p className="error" role="status">Customer accounts are not configured yet. Guest checkout is still available.</p>}
    <label className="field"><span>Full name</span><input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
    <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
    <label className="field"><span>Phone number</span><input name="phone" type="tel" inputMode="numeric" autoComplete="tel" required minLength={11} maxLength={11} pattern="[0-9]{11}" placeholder="08012345678" value={phone} onChange={(event) => setPhone(event.currentTarget.value.replace(/\D/g, "").slice(0, 11))} /></label>
    <PasswordField id="customer-register-password" label="Password" name="password" autoComplete="new-password" minLength={10} maxLength={128} />
    <small className="muted">Use at least 10 characters.</small>
    <Feedback state={state} />
    <button className="btn btn-primary btn-block" disabled={pending || phone.length !== 11}>{pending ? "Creating account…" : "Create account"}</button>
    <p className="small muted">Already have an account? <Link href="/account/login">Sign in</Link></p>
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
