'use client';
import { useState } from 'react';
export default function LoginForm(){
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setError('');
    const data=new FormData(event.currentTarget);
    try{
      const response=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:data.get('email'),password:data.get('password')})});
      if(!response.ok){const result=await response.json();throw Error(result.error || 'Sign in failed.');}
      window.location.assign('/admin');
    }catch(e){setError(e instanceof Error?e.message:'Sign in failed.');setBusy(false);}
  }
  return <form onSubmit={submit}><label>Email<input className="w-full" name="email" type="email" autoComplete="username" required maxLength={254}/></label><label>Password<input className="w-full" name="password" type="password" autoComplete="current-password" required maxLength={256}/></label><button className="primary-button" type="submit" disabled={busy}>{busy?'Signing in…':'Sign in'}</button><p role="alert" style={{marginTop:20}}>{error}</p></form>;
}
