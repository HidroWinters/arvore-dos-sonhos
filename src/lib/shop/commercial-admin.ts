import 'server-only';
import {cookies} from 'next/headers';
import {createClient} from '@/lib/supabase/server';
import {validDemoSession,demoCookie} from '../shop/demo-admin';
import {pilotOnly,saleMode} from './commercial';
import {storefront} from './commercial-http';

export async function isShopAdmin() {
  if(saleMode()==='preview') return validDemoSession((await cookies()).get(demoCookie)?.value);
  if(saleMode()!=='live') return false;
  const auth=await createClient();
  if(!auth) return false;
  const {data:{user}}=await auth.auth.getUser();
  if(!user) return false;
  const {data,error}=await auth.from('admin_members').select('user_id').eq('user_id',user.id).maybeSingle();
  return !error&&Boolean(data);
}

export async function storefrontForViewer() {
  return storefront(pilotOnly()&&await isShopAdmin());
}
