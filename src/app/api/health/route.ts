import { createClient } from '@/lib/supabase/server';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const client = await createClient();
    if (!client) return Response.json({status:'unconfigured',database:'not_verified'}, {status:503});
    const { error } = await client.from('trees').select('id').limit(1);
    return Response.json({status:error?'degraded':'ok',database:error?'unavailable':'reachable'}, {status:error?503:200});
  } catch { return Response.json({status:'degraded',database:'unavailable'}, {status:503}); }
}
