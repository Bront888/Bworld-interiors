"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/app/b/admin/login/actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});

  return (
    <form action={action} className="form">
      <label className="field">
        <span>Email</span>
        <input name="email" type="email" required autoComplete="username" maxLength={200} autoFocus />
      </label>
      <label className="field">
        <span>Password</span>
        <input name="password" type="password" required autoComplete="current-password" maxLength={128} />
      </label>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
