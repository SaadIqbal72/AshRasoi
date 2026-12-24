import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

/**
 * Runs before every page.
 * 1. Tells the dashboard which address was asked for (x-dash-path), so sign-in can send people back to that page.
 * 2. Keeps the Supabase sign-in fresh: the session cookie is checked and renewed when needed (not in sample mode).
 */
export async function proxy(request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const asked = request.nextUrl.pathname.startsWith('/dashboard') ? request.nextUrl.pathname + request.nextUrl.search : null;
  const pass = () => {
    if (!asked) return NextResponse.next({ request });
    const headers = new Headers(request.headers);
    headers.set('x-dash-path', asked);
    return NextResponse.next({ request: { headers } });
  };

  if (process.env.NEXT_PUBLIC_DATA_SOURCE !== 'supabase' || !url || !key) return pass();
  let response = pass();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = pass();
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  // skip images, fonts and Next.js files
  matcher: ['/((?!_next/static|_next/image|images|favicon.ico|.*\\.(?:jpg|jpeg|png|svg|webp|woff2?)$).*)'],
};
