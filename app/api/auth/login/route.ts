import { cookies } from 'next/headers';
import { sameOrigin } from '@/lib/data';
import { allowLoginAttempt, ensureSchemaOnce } from '@/lib/database';
import { checkMfa, mfaStatus } from '@/lib/mfa';
import { audit } from '@/lib/audit';
import { authConfigured, createSession, verifyPassword, SESSION_COOKIE, SESSION_SECONDS } from '@/lib/admin-session';
export const runtime='nodejs';
export async function POST(request:Request){
  if(!sameOrigin(request))return Response.json({error:'Request not allowed.'},{status:403});
  if(!authConfigured())return Response.json({error:'Administrator sign in is not configured.'},{status:503});
  try{
    if(Number(request.headers.get('content-length'))>4096)return Response.json({error:'Request too large.'},{status:413});
    const body=await request.text();
    if(body.length>4096)return Response.json({error:'Request too large.'},{status:413});
    let data;try{data=JSON.parse(body);}catch{return Response.json({error:'Invalid request.'},{status:400});}
    if(!data || typeof data.email!=='string' || typeof data.password!=='string' || data.email.length>254 || data.password.length>256)
      return Response.json({error:'Invalid credentials.'},{status:400});
    await ensureSchemaOnce();
    if(!await allowLoginAttempt())return Response.json({error:'Too many attempts. Try again in 15 minutes.'},{status:429,headers:{'Retry-After':'900'}});
    if(!await verifyPassword(data.email,data.password))return Response.json({error:'Email or password is incorrect.'},{status:401});
    if((await mfaStatus()).enabled){
      const code=typeof data.code==='string'?data.code.slice(0,40):'';
      if(!code.trim())return Response.json({mfa:true,error:'Enter the code from your authenticator app.'},{status:401});
      if(!await checkMfa(code)){await audit('admin.code_refused');return Response.json({mfa:true,error:'That code did not match. Wait for the next one, or use a recovery code.'},{status:401});}
    }
    await audit('admin.sign_in');
    (await cookies()).set(SESSION_COOKIE,createSession(),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:SESSION_SECONDS});
    return Response.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  }catch{console.error('Admin sign-in unavailable.');return Response.json({error:'Sign in is temporarily unavailable.'},{status:503});}
}
