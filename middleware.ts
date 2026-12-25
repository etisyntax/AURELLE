import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { rolesFor } from "@/lib/auth/roles";

// Runs only on the signed-in areas (/account, /staff, /admin):
// 1. refreshes the Supabase session cookie so sign-ins don't silently expire;
// 2. sends anyone not signed in to the sign-in page.
// Public pages skip it completely, so they never wait on a trip to Supabase and
// can be served straight from Vercel's cache. The database (RLS) is the real lock.
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser();
  const allowed = rolesFor(request.nextUrl.pathname);
  if (!allowed) return response;

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }

  // The role check happens once, in each area's layout (requireRole), so it isn't
  // paid for twice on every click.
  return response;
}

export const config = {
  matcher: ["/account/:path*", "/staff/:path*", "/admin/:path*"],
};
