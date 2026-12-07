"use client";

import { useActionState } from "react";
import { activateAdmin } from "../actions";
import { inputClass, labelClass, primaryClass } from "../controls";

export default function SetupCodeForm() {
  const [state, action, pending] = useActionState(activateAdmin, {});

  return (
    <form action={action} className="mt-6 grid gap-4">
      <label className={labelClass}>
        Setup code
        <input name="setupCode" type="password" autoComplete="one-time-code" autoCapitalize="none"
          spellCheck={false} required maxLength={32} className={inputClass} />
      </label>
      {state.error && <p role="alert" className="text-sm font-medium text-danger">{state.error}</p>}
      <button type="submit" disabled={pending} className={primaryClass}>{pending ? "Checking code…" : "Activate admin access"}</button>
    </form>
  );
}
