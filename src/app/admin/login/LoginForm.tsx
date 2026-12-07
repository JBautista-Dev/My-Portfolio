"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { signIn, signInWithGoogle } from "../actions";
import { buttonClass, inputClass, labelClass, primaryClass } from "../controls";

function GoogleButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>{pending ? "Opening Google…" : "Sign in with Google"}</button>;
}

export default function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const [state, action, pending] = useActionState(signIn, {});

  return (
    <>
      {googleEnabled && <form action={signInWithGoogle} className="mt-7"><GoogleButton /></form>}
      <form action={action} className={`mt-7 grid gap-4 ${googleEnabled ? "border-t border-border pt-6" : ""}`}>
        <label className={labelClass}>
          Username or email
          <input name="login" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={254} className={inputClass} />
        </label>
        <label className={labelClass}>
          Password
          <input name="password" type="password" autoComplete="current-password" required maxLength={1024} className={inputClass} />
        </label>
        {state.error && <p role="alert" className="text-sm font-medium text-danger">{state.error}</p>}
        <button type="submit" disabled={pending} className={primaryClass}>{pending ? "Signing in…" : "Sign in"}</button>
      </form>
    </>
  );
}
