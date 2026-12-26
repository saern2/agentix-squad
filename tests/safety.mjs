import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
function load(file, modules) {
  const out = {};
  new Function('require', 'exports', ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)((n) => modules[n] ?? require(n), out);
  return out;
}

/* Sign-up signs existing members in, so it must obey the same attempt limit as sign-in. */
const keys = [];
let allowed = true, existing = { id: '1', email: 'a@example.test', password_hash: 'h', status: 'approved', phone: '', country: '' }, passwordOk = false, checked = 0, cookie = false;
const memberAttemptKey = (e) => 'member:' + e;
const common = {
  'next/headers': { cookies: async () => ({ set: () => { cookie = true; } }) },
  '@/lib/data': { sameOrigin: () => true },
  '@/lib/request': { readJson: async (r) => ({ data: await r.json() }), noStore: {} },
  '@/lib/database': { ensureSchemaOnce: async () => ({ ok: true }), memberAttemptKey, allowLoginAttempt: async (_now, key) => { keys.push(key); return allowed; } },
  '@/lib/application': { phoneSchema: require('zod').z.string() },
  '@/lib/members': { memberByEmail: async () => existing, publicMember: (m) => m, touchLogin: async () => {}, updateMemberContact: async () => {}, createMember: async () => ({ id: '2', password_hash: 'h' }) },
  '@/lib/member-session': { memberAuthConfigured: () => true, checkPassword: async () => { checked++; return passwordOk; }, createMemberSession: () => 't', hashPassword: async () => 'h', memberCookieOptions: () => ({}), MEMBER_COOKIE: 'm' },
};
const signup = load('app/api/members/signup/route.ts', common), login = load('app/api/members/login/route.ts', common);
const req = () => new Request('https://x.test', { method: 'POST', body: JSON.stringify({ fullName: 'Ada L', email: 'A@example.test', password: 'password1' }) });

assert.equal((await signup.POST(req())).status, 409);
assert.equal((await login.POST(req())).status, 401);
assert.deepEqual(keys, ['member:a@example.test', 'member:a@example.test'], 'both routes share one counter');
allowed = false; passwordOk = true; checked = 0;
assert.equal((await signup.POST(req())).status, 429);
assert.equal(checked, 0, 'no password is checked once the limit is reached');
assert.equal(cookie, false);
allowed = true;
assert.equal((await signup.POST(req())).status, 200); assert(cookie);
existing = null; keys.length = 0;
assert.equal((await signup.POST(req())).status, 201);
assert.equal(keys.length, 0, 'new accounts do not use the sign-in counter');

/* The public health check reveals no configuration. */
let admin = false;
const health = load('app/api/health/route.ts', {
  '@/lib/database': { ensureSchemaOnce: async () => ({ ok: true }), pool: () => ({ query: async () => [[{ t: 'members' }]] }) },
  '@/lib/admin-session': { adminConfigurationNote: () => 'secret note', authConfigured: () => true },
  '@/lib/member-session': { memberAuthConfigured: () => true }, '@/lib/site-settings': { isLmsOpen: async () => true },
  '@/lib/data': { isAdmin: async () => admin }, '@/lib/schema.mjs': { REQUIRED_TABLES: ['members'] },
});
assert.deepEqual(await (await health.GET()).json(), { ok: true, database: 'ok' });
admin = true;
assert.equal((await (await health.GET()).json()).adminNote, 'secret note');
console.log('Passed: sign-up shares the sign-in attempt limit; public health check hides configuration.');
