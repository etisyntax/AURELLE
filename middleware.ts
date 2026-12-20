import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { rolesFor, homeFor, type AppRole } from "@/lib/auth/roles";

// Runs before every page request:
// 1. refreshes the Supabase session cookie so sign-ins don't silently expire;
// 2. keeps people out of areas their role can't use (/account, /staff, /admin).
// The database (RLS) is still the real lock. This just gives a clean redirect.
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

  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  const role = (data?.role ?? "customer") as AppRole;
  if (!allowed.includes(role)) {
    const url = request.nextUrl.clone();
    url.pathname = homeFor(role);
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Skip static files, images and API routes (route handlers check auth themselves).
  matcher: ["/((?!_next/static|_next/image|api|favicon.ico|icon|og|.*\\.(?:svg|png|jpg|jpeg|webp|avif)$).*)"],
};
