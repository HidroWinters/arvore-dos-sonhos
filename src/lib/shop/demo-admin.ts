import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';

export const demoCookie='arvore-demo-admin';
export const sessionAge=60*60*8;
const digest=(value:string)=>createHash('sha256').update(value).digest();
const same=(a:string,b:string)=>timingSafeEqual(digest(a),digest(b));
export const adminPassword=()=>process.env.ARVORE_DEMO_ADMIN_PASSWORD;
const sign=(value:string,key:string)=>createHmac('sha256',key).update(value).digest('base64url');

export function passwordMatches(input:unknown) {
  const password=adminPassword();
  return Boolean(password&&typeof input==='string'&&input.length<=128&&same(password,input));
}

export function createDemoSession() {
  const body=`${Date.now()+sessionAge*1000}.${randomBytes(18).toString('base64url')}`;
  return body+'.'+sign(body,adminPassword()!);
}

export function validDemoSession(value?:string) {
  const password=adminPassword();
  if(!password||!value||value.length>160)return false;
  const [expires,nonce,signature,extra]=value.split('.');
  return !extra&&Boolean(nonce&&signature)&&Number(expires)>Date.now()&&same(signature,sign(expires+'.'+nonce,password));
}
