import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";

export type Member = {
  id: string;
  display_name: string;
  role: "mentee" | "mentor" | "exec";
  discord_id: string | null;
};

/** The signed-in person. Sends anyone who isn't on the whitelist away. */
export const requireMember = cache(async (): Promise<Member> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/sign-in");

  const { data, error } = await supabase
    .from("members")
    .select("id, display_name, role, discord_id")
    .eq("email", String(auth.claims.email).toLowerCase())
    .maybeSingle<Member>();
  if (error) throw error;
  if (!data) redirect("/not-on-list");
  return data;
});
