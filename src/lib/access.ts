import 'server-only';
import { createClient } from '@/lib/supabase/server';
export async function access() {
  const client = await createClient();
  if (!client) return { configured: false, user: null, admin: false };
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return { configured: true, user: null, admin: false };
  const { data } = await client.from('admin_members').select('user_id').eq('user_id',user.id).maybeSingle();
  return { configured: true, user, admin: !!data };
}
