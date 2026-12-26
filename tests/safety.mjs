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

/* Members: wrong passwords are limited before any password is checked. */
const keys = [];
let allowed = true, existing = { id: '1', email: 'a@example.test', password_hash: 'h', status: 'approved', phone: '', country: '' }, passwordOk = false, checked = 0, cookie = false;
const memberAttemptKey = (e) => 'member:' + e;
const common = {
  'next/headers': { cookies: async () => ({ set: () => { cookie = true; } }) },
  '@/lib/data': { sameOrigin: () => true },
  '@/lib/request': { readJson: async (r) => ({ data: await r.json() }), noStore: {} },
  '@/lib/database': { ensureSchemaOnce: async () => ({ ok: true }), memberAttemptKey, allowLoginAttempt: async (_now, key) => { keys.push(key); return allowed; } },
  '@/lib/members': { memberByEmail: async () => existing, publicMember: (m) => m, touchLogin: async () => {}, updateMemberContact: async () => {}, createMember: async () => ({ id: '2', password_hash: 'h' }) },
  '@/lib/member-session': { memberAuthConfigured: () => true, checkPassword: async () => { checked++; return passwordOk; }, createMemberSession: () => 't', hashPassword: async () => 'h', memberCookieOptions: () => ({}), MEMBER_COOKIE: 'm' },
};
const login = load('app/api/members/login/route.ts', common);
const req = (body = { email: 'A@example.test', password: 'password1' }) => new Request('https://x.test', { method: 'POST', body: JSON.stringify(body) });
assert.equal((await login.POST(req())).status, 401);
assert.deepEqual(keys, ['member:a@example.test']);
allowed = false; passwordOk = true; checked = 0;
assert.equal((await login.POST(req())).status, 429);
assert.equal(checked, 0, 'no password is checked once the limit is reached');
assert.equal(cookie, false);
allowed = true;
assert.equal((await login.POST(req())).status, 200); assert(cookie);

/* Links from emails: single use, scholarship terms required, paused members refused. */
let link = { kind: 'invite_scholarship', subject: '1' }, consumed = 0, saved = 0, accepted = 0, free = true;
cookie = false;
const setPassword = load('app/api/members/set-password/route.ts', { ...common,
  '@/lib/links': { readLink: async () => link, consumeLink: async () => { consumed++; const f = free; free = false; return f; }, cancelLinks: async () => {} },
  '@/lib/members': { memberById: async () => existing, setMemberPassword: async () => { saved++; }, acceptScholarshipTerms: async () => { accepted++; } } });
const choose = (o = {}) => setPassword.POST(req({ token: 't', password: 'password1', ...o }));
assert.equal((await choose({ password: 'short' })).status, 400);
assert.equal((await choose()).status, 400, 'terms must be accepted'); assert.equal(consumed, 0, 'a refused form does not use up the link');
assert.equal((await choose({ acceptTerms: true })).status, 200); assert.deepEqual([saved, accepted, cookie], [1, 1, true]);
assert.equal((await choose({ acceptTerms: true })).status, 410, 'second use'); assert.equal(saved, 1);
link = { kind: 'draft', subject: 'a@example.test' }; free = true; assert.equal((await choose()).status, 410, 'a saved-draft link cannot set a password');
link = { kind: 'password', subject: '1' }; existing = { ...existing, status: 'blocked' }; assert.equal((await choose()).status, 410);
link = null; assert.equal((await choose()).status, 410);

/* Two-step sign-in: published RFC 6238 test values, no reuse, limited clock drift. */
process.env.SESSION_SECRET = 'x'.repeat(40);
const mfa = load('lib/mfa.ts', { './database': { database: () => { throw new Error('unused'); } } }), secret = Buffer.from('12345678901234567890');
for (const [t, code] of [[59, '287082'], [1111111109, '081804'], [1234567890, '005924'], [20000000000, '353130']]) assert.equal(mfa.codeAt(secret, Math.floor(t / 30)), code);
const at = 1111111109_000, step = Math.floor(at / 30000);
assert.equal(mfa.matchCode(secret, '081804', 0, at), step);
assert.equal(mfa.matchCode(secret, '081804', step, at), null, 'a used code is refused');
assert.equal(mfa.matchCode(secret, '081804', 0, at + 30_000), step); assert.equal(mfa.matchCode(secret, '081804', 0, at + 90_000), null);
assert.equal(mfa.base32(Buffer.from('foobar')), 'MZXW6YTBOI');
assert.deepEqual(mfa.open(mfa.seal(secret)), secret);
process.env.SESSION_SECRET = 'y'.repeat(40); const sealed = (() => { process.env.SESSION_SECRET = 'x'.repeat(40); return mfa.seal(secret); })(); process.env.SESSION_SECRET = 'y'.repeat(40);
assert.throws(() => mfa.open(sealed), 'another key cannot read it');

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
console.log('Passed: sign-in limit, single-use password links, two-step codes, private health check.');
