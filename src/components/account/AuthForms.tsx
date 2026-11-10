"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { NIGERIAN_STATES } from "@/lib/config";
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

export function CustomerSignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<CustomerAuthState, FormData>(customerSignInAction, {});
  return <form action={action} className="form">
    <input type="hidden" name="next" value={next} />
    <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
    <PasswordField id="customer-sign-in-password" label="Password" name="password" autoComplete="current-password" maxLength={128} />
    <Feedback state={state} />
    <button className="btn btn-primary btn-block" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    <p className="small muted"><Link href="/account/recover">Forgot your password?</Link></p>
  </form>;
}

export function CustomerRegisterForm({ configured, next }: { configured: boolean; next: string }) {
  const [state, action, pending] = useActionState<CustomerAuthState, FormData>(customerRegisterAction, {});
  const [phone, setPhone] = useState("");
  if (state.message) {
    return <div className="account-register-confirmation" role="status" aria-live="polite">
      <p className="eyebrow">One more step</p>
      <h1 className="display">Check your email</h1>
      <p className="muted">If registration succeeds, we’ve sent a confirmation link. Check your Gmail or email inbox, including the spam folder, and follow the link to confirm your account.{next === "/checkout" ? " Your cart is saved on this device, and the link brings you back to checkout." : ""}</p>
      <Link href={`/account/login?next=${encodeURIComponent(next)}`} className="btn btn-primary btn-block">Go to sign in</Link>
      <Link href="/shop" className="btn btn-ghost btn-block">Keep browsing the shop</Link>
    </div>;
  }

  return <form action={action} className="form">
    <p className="eyebrow">A more personal shopping experience</p>
    <h1 className="display">Create your account</h1>
    <p className="muted">An account is needed to place an order. Every order is saved to your account, so you can track it any time.</p>
    {!configured && <p className="error" role="status">Customer accounts are not configured yet, so orders can't be placed right now.</p>}
    <input type="hidden" name="next" value={next} />
    <label className="field"><span>Full name</span><input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
    <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
    <label className="field"><span>Phone number</span><input name="phone" type="tel" inputMode="numeric" autoComplete="tel" required minLength={11} maxLength={11} pattern="[0-9]{11}" placeholder="08012345678" value={phone} onChange={(event) => setPhone(event.currentTarget.value.replace(/\D/g, "").slice(0, 11))} /></label>
    <fieldset className="field-group">
      <legend>Delivery address <span className="muted small">(optional — fills in checkout for you)</span></legend>
      <label className="field"><span>Address</span><input name="address" autoComplete="street-address" minLength={5} maxLength={200} /></label>
      <div className="field-row">
        <label className="field"><span>City / Area</span><input name="city" autoComplete="address-level2" maxLength={80} /></label>
        <label className="field"><span>State</span>
          <select name="state" defaultValue="">
            <option value="">Select state</option>
            {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>
    </fieldset>
    <PasswordField id="customer-register-password" label="Password" name="password" autoComplete="new-password" minLength={10} maxLength={128} />
    <small className="muted">Use at least 10 characters.</small>
    <Feedback state={state} />
    <button className="btn btn-primary btn-block" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
    <p className="small muted">Already have an account? <Link href={`/account/login?next=${encodeURIComponent(next)}`}>Sign in</Link></p>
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
