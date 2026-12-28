import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Talks to Supabase as the signed-in person, so the database rules apply. */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Pages can't write cookies. src/proxy.ts refreshes the session instead.
          }
        },
      },
    },
  );
}
