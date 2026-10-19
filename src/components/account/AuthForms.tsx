"use client";

import Link from "next/link";
import { useActionState } from "react";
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

export function CustomerSignInForm() {
  const [state, action, pending] = useActionState<CustomerAuthState, FormData>(customerSignInAction, {});
  return <form action={action} className="form">
    <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
    <label className="field"><span>Password</span><input name="password" type="password" autoComplete="current-password" required maxLength={128} /></label>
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
    <label className="field"><span>Password</span><input name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={128} /><small className="muted">Use at least 10 characters.</small></label>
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
    <label className="field"><span>New password</span><input name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={128} /></label>
    <label className="field"><span>Confirm password</span><input name="confirmation" type="password" autoComplete="new-password" required minLength={10} maxLength={128} /></label>
    <Feedback state={state} />
    <button className="btn btn-primary btn-block" disabled={pending}>{pending ? "Updating…" : "Update password"}</button>
  </form>;
}
