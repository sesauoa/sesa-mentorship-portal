"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, { step: "email", upi: "" });
  const error = state.error && (
    <p role="alert" className="font-bold text-red-700">
      {state.error}
    </p>
  );

  if (state.step === "code") {
    return (
      <form key="code" action={action} className="flex flex-col gap-4">
        <p>
          If <strong>{state.upi}@aucklanduni.ac.nz</strong> is on the list, a code is on its way.
          Check junk too.
        </p>
        <label htmlFor="code" className="text-[17px] font-extrabold">
          Your code
        </label>
        <input
          id="code"
          name="code"
          required
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          className="field font-mono text-2xl tracking-[0.3em]"
        />
        {error}
        <button disabled={pending} className="sticker btn">
          {pending ? "Checking…" : "Sign in"}
        </button>
        {/* A plain link on purpose: reloading the page resets the form. */}
        <a href="/sign-in" className="link self-start py-2 font-bold">
          Start again
        </a>
      </form>
    );
  }

  return (
    <form key="email" action={action} className="flex flex-col gap-4">
      <label htmlFor="upi" className="text-[17px] font-extrabold">
        Your UoA email
      </label>
      <div className="field flex items-center overflow-hidden !p-0 focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-teal">
        <input
          id="upi"
          name="upi"
          required
          defaultValue={state.upi}
          autoCapitalize="none"
          autoComplete="username"
          spellCheck={false}
          placeholder="mkim123"
          className="min-h-13 min-w-0 flex-1 px-4 text-[17px] outline-none"
        />
        <span className="flex min-h-13 items-center border-l-2 border-navy-deep bg-paper px-3 text-[15px] font-bold text-muted">
          @aucklanduni.ac.nz
        </span>
      </div>
      {error}
      <button disabled={pending} className="sticker btn">
        {pending ? "Sending…" : "Send me a code"}
      </button>
    </form>
  );
}
