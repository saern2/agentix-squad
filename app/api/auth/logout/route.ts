import { cookies } from 'next/headers';
import { sameOrigin } from '@/lib/data';
import { SESSION_COOKIE } from '@/lib/admin-session';
export async function POST(request:Request){
  if(!sameOrigin(request))return Response.json({error:'Request not allowed.'},{status:403});
  (await cookies()).set(SESSION_COOKIE,'',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:0});
  return new Response(null,{status:303,headers:{Location:'/admin/login','Cache-Control':'no-store'}});
}
