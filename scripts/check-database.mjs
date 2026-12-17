import { createClient } from '@supabase/supabase-js';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if(!url||!key){console.error('Supabase configuration missing. No connection verified.');process.exit(1)}
const client=createClient(url,key,{auth:{persistSession:false}});
const {error}=await client.from('trees').select('id').limit(1);
if(error){console.error('Database check failed. Verify project URL, publishable key and migrations.');process.exit(1)}
console.log('Supabase public catalog query succeeded. Authenticated RLS tests still required.');
