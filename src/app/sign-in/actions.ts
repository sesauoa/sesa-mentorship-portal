"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type SignInState = { step: "email" | "code"; upi: string; error?: string };

// Accepts "mkim123" or the full address.
const Upi = z
  .string()
  .trim()
  .toLowerCase()
  .transform((s) => s.replace(/@aucklanduni\.ac\.nz$/, ""))
  .pipe(z.string().regex(/^[a-z0-9._-]{2,30}$/));

const toEmail = (upi: string) => `${upi}@aucklanduni.ac.nz`;

export async function signIn(previous: SignInState, form: FormData): Promise<SignInState> {
  return form.has("code") ? checkCode(previous, form) : sendCode(form);
}

async function sendCode(form: FormData): Promise<SignInState> {
  const typed = String(form.get("upi") ?? "");
  const upi = Upi.safeParse(typed);
  if (!upi.success) {
    return {
      step: "email",
      upi: typed,
      error: "That doesn't look like a UoA username, e.g. mkim123.",
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email: toEmail(upi.data) });

  if (error?.status === 429) {
    return {
      step: "email",
      upi: upi.data,
      error: "Too many tries. Wait a minute, then try again.",
    };
  }
  // 403 means they're not on the list. We show the same next step either way,
  // so this form can't be used to find out who's in the programme.
  if (error && error.status !== 403) {
    console.error("signInWithOtp failed", error.code, error.status);
    return {
      step: "email",
      upi: upi.data,
      error: "We couldn't send a code. Try again in a minute.",
    };
  }
  return { step: "code", upi: upi.data };
}

async function checkCode(previous: SignInState, form: FormData): Promise<SignInState> {
  const upi = Upi.safeParse(previous.upi);
  if (!upi.success) return { step: "email", upi: "" };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: toEmail(upi.data),
    token: String(form.get("code")).replace(/\s/g, ""),
    type: "email",
  });
  if (error) {
    return {
      step: "code",
      upi: upi.data,
      error: "That code didn't work. Check it, or get a new one.",
    };
  }
  redirect("/");
}
