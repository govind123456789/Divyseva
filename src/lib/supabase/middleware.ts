import { createServerClient } from "@supabase/ssr";
import { requireSupabaseEnv } from "./env";
import { NextResponse, type NextRequest } from "next/server";

/** Refreshes the Supabase session cookie and guards /admin. */
export async function updateSession(request: NextRequest) {
  const { url, anonKey } = requireSupabaseEnv();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    url,
    anonKey,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  if (!user && path.startsWith("/admin") && path !== "/admin/login") {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return response;
}
