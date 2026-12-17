import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseConfig } from '@/lib/config';
export async function middleware(request: NextRequest) {
  const config = getSupabaseConfig();
  if (!config) return NextResponse.next();
  let response = NextResponse.next({ request });
  const client = createServerClient(config.url, config.key, { cookies: {
    getAll: () => request.cookies.getAll(),
    setAll: items => {
      items.forEach(({name,value}) => request.cookies.set(name,value));
      response = NextResponse.next({ request });
      items.forEach(({name,value,options}) => response.cookies.set(name,value,options));
    }
  }});
  await client.auth.getClaims();
  response.headers.set('Cache-Control','private, no-store');
  return response;
}
// The Netlify adapter can package this Web API-only session refresh as an Edge function.
export const config = { runtime: 'experimental-edge', matcher: ['/admin/:path*','/account/:path*','/saved-trees/:path*'] };
