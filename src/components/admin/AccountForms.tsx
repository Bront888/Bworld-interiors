"use client";

import { useActionState } from "react";
import { changePasswordAction, createAdminAction, type FormState } from "@/app/b/admin/(panel)/actions";

function Result({ state }: { state: FormState }) {
  if (state.error)
    return (
      <p className="error" role="alert">
        {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p className="notice" role="status">
        {state.ok}
      </p>
    );
  return null;
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePasswordAction, {});
  return (
    <form action={action} className="glass panel form">
      <h2 className="summary-title">Change your password</h2>
      <label className="field">
        <span>Current password</span>
        <input name="current" type="password" required autoComplete="current-password" maxLength={128} />
      </label>
      <label className="field">
        <span>New password (at least 10 characters)</span>
        <input name="next" type="password" required autoComplete="new-password" minLength={10} maxLength={128} />
      </label>
      <label className="field">
        <span>Repeat new password</span>
        <input name="confirm" type="password" required autoComplete="new-password" minLength={10} maxLength={128} />
      </label>
      <Result state={state} />
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}

export function AddAdminForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createAdminAction, {});
  return (
    <form action={action} className="glass panel form">
      <h2 className="summary-title">Add another admin</h2>
      <p className="muted small">They&apos;ll be able to add, edit, archive and delete products. Share the password with them privately.</p>
      <label className="field">
        <span>Name (optional)</span>
        <input name="name" autoComplete="off" maxLength={100} />
      </label>
      <label className="field">
        <span>Email</span>
        <input name="email" type="email" required autoComplete="off" maxLength={200} />
      </label>
      <label className="field">
        <span>Temporary password (at least 10 characters)</span>
        <input name="password" type="password" required autoComplete="new-password" minLength={10} maxLength={128} />
      </label>
      <Result state={state} />
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Creating…" : "Create admin"}
      </button>
    </form>
  );
}
