import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Discord sends people back here after they approve the link. */
export async function GET(request: NextRequest) {
  const back = (path: string) => NextResponse.redirect(new URL(path, request.nextUrl.origin));
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return back("/?discord=failed");

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return back("/?discord=failed");

  const { data: synced } = await supabase.rpc("sync_discord");
  return back(synced ? "/" : "/?discord=failed");
}
