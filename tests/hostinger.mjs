import assert from 'node:assert/strict';
import { scryptSync, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import ts from 'typescript';
import { createRequire } from 'node:module';
import { createSession, validSession, verifyPassword, authConfigured, SESSION_SECONDS } from '../lib/admin-session.ts';
import { mysqlConfig } from '../lib/mysql-config.mjs';
const require=createRequire(import.meta.url);
function load(file,modules={}){const out={};new Function('require','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(name=>modules[name]??require(name),out);return out;}
const salt=randomBytes(16).toString('hex'),password='Only a temporary test password!';
process.env.ADMIN_EMAIL='owner@example.test';
process.env.ADMIN_PASSWORD_HASH='scrypt:'+salt+':'+scryptSync(password,salt,64).toString('hex');
process.env.SESSION_SECRET=randomBytes(48).toString('hex');
assert(authConfigured());
assert(await verifyPassword('OWNER@example.test',password));
assert.equal(await verifyPassword('intruder@example.test',password),false);
assert.equal(await verifyPassword('owner@example.test','wrong'),false);
// plain ADMIN_PASSWORD fallback when no valid hash is set
process.env.ADMIN_PASSWORD_HASH='not-a-hash';process.env.ADMIN_PASSWORD='plain fallback password';
assert(await verifyPassword('owner@example.test','plain fallback password'));
assert.equal(await verifyPassword('owner@example.test','wrong'),false);
process.env.ADMIN_PASSWORD_HASH='scrypt:'+salt+':'+scryptSync(password,salt,64).toString('hex');delete process.env.ADMIN_PASSWORD;
const now=Date.now(),session=createSession(now);
assert(validSession(session,now+1000));
assert.equal(validSession(session,now+SESSION_SECONDS*1000),false);
assert.equal(validSession(session+'.extra',now),false);
assert.equal(validSession('invalid',now),false);
const [body,sig]=session.split('.');
assert.equal(validSession(Buffer.from(JSON.stringify({email:'intruder@example.test',exp:now+10000})).toString('base64url')+'.'+sig,now),false);
const oldHash=process.env.ADMIN_PASSWORD_HASH;
process.env.ADMIN_PASSWORD_HASH=oldHash+'0';assert.equal(validSession(session,now),false);process.env.ADMIN_PASSWORD_HASH=oldHash;
const oldSecret=process.env.SESSION_SECRET;
process.env.SESSION_SECRET='short';assert.equal(validSession(session,now),false);process.env.SESSION_SECRET=oldSecret;
assert.throws(()=>mysqlConfig({}),/Configure MYSQL/);
const dbconfig=mysqlConfig({MYSQL_HOST:'localhost',MYSQL_DATABASE:'test',MYSQL_USER:'test',MYSQL_PASSWORD:'secret',MYSQL_SSL:'true'});
assert.equal(dbconfig.ssl.rejectUnauthorized,true);
process.env.APP_URL='https://agentix.example';process.env.NODE_ENV='production';
let cookie;
const data=load('lib/data.ts',{'next/headers':{cookies:async()=>({get:()=>cookie})},'./database':{database:()=>({})},'./admin-session':{SESSION_COOKIE:'agentix_admin',validSession}});
assert(data.sameOrigin(new Request('http://internal:3000/api',{headers:{origin:'https://agentix.example'}})));
assert(data.sameOrigin(new Request('http://internal:3000/api',{headers:{origin:'https://www.agentix.example'}})),'www is the same site');
assert(data.sameOrigin(new Request('http://internal:3000/api',{headers:{origin:'https://other.example','sec-fetch-site':'same-origin'}})),'browser same-origin signal');
assert(data.sameOrigin(new Request('http://internal:3000/api',{headers:{origin:'https://custom.example','x-forwarded-host':'custom.example'}})),'proxy-forwarded host');
assert(data.sameOrigin(new Request('http://internal:3000/api',{headers:{origin:'https://custom.example',host:'custom.example:3000'}})),'request host');
assert.equal(data.sameOrigin(new Request('https://agentix.example/api',{headers:{origin:'https://evil.example'}})),false);
assert.equal(data.sameOrigin(new Request('https://agentix.example/api',{headers:{origin:'https://evil.example','sec-fetch-site':'cross-site'}})),false);
assert.equal(data.sameOrigin(new Request('https://agentix.example/api',{headers:{origin:'https://evil.example',host:'agentix.example'}})),false);
assert.equal(data.sameOrigin(new Request('https://agentix.example/api')),false);
const saved=process.env.APP_URL;delete process.env.APP_URL;
assert(data.sameOrigin(new Request('http://internal:3000/api',{headers:{origin:'https://agentixsquad.com',host:'agentixsquad.com'}})),'works without APP_URL');
assert.equal(data.sameOrigin(new Request('https://agentix.example/api',{headers:{origin:'https://evil.example'}})),false);
process.env.APP_URL=saved;
assert.equal(await data.isAdmin(),false);cookie={value:session};assert.equal(await data.isAdmin(),true);cookie={value:'forged'};assert.equal(await data.isAdmin(),false);
let allowed=true,attempt=true,correct=false,cookieSet=false,mfaOn=false,codeOk=false;
const login=load('app/api/auth/login/route.ts',{
 'next/headers':{cookies:async()=>({set:()=>{cookieSet=true}})},
 '@/lib/data':{sameOrigin:()=>allowed},
 '@/lib/database':{allowLoginAttempt:async()=>attempt,ensureSchemaOnce:async()=>({ok:true,at:0})},
 '@/lib/audit':{audit:async()=>{}},'@/lib/mfa':{mfaStatus:async()=>({enabled:mfaOn}),checkMfa:async()=>codeOk},
 '@/lib/admin-session':{authConfigured:()=>true,createSession:()=>session,verifyPassword:async()=>correct,SESSION_COOKIE:'agentix_admin',SESSION_SECONDS}
});
const request=(body=JSON.stringify({email:'owner@example.test',password}))=>new Request('https://agentix.example/api/auth/login',{method:'POST',body});
allowed=false;assert.equal((await login.POST(request())).status,403);
allowed=true;assert.equal((await login.POST(request('not json'))).status,400);
assert.equal((await login.POST(request('x'.repeat(5000)))).status,413);
assert.equal((await login.POST(request())).status,401);assert.equal(cookieSet,false);
attempt=false;correct=true;assert.equal((await login.POST(request())).status,429);assert.equal(cookieSet,false);
attempt=true;assert.equal((await login.POST(request())).status,200);assert(cookieSet);
cookieSet=false;mfaOn=true;let second=await login.POST(request());assert.equal(second.status,401);assert.equal((await second.json()).mfa,true);assert.equal(cookieSet,false,'a password alone is not enough with two-step sign-in');
codeOk=true;assert.equal((await login.POST(request(JSON.stringify({email:'owner@example.test',password,code:'123456'})))).status,200);assert(cookieSet);
console.log('Passed: passwords, session expiry/tampering/rotation, admin protection, CSRF, login throttling and DB config.');
