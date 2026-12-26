import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
function load(file, modules = {}) {
  const out = {};
  new Function('require', 'exports', ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)((name) => modules[name] ?? require(name), out);
  return out;
}

// --- schemas ----------------------------------------------------------------
const app = load('lib/application.ts', { './offer': load('lib/offer.ts') });
const account = { fullName: 'Test Learner', email: 'TEST@example.com', phone: '+92 300 1234567', country: 'Pakistan', password: 'a-strong-password' };
assert.equal(app.accountSchema.parse(account).email, 'test@example.com');
for (const patch of [{ fullName: 'A' }, { email: 'wrong' }, { phone: '123' }, { country: '' }, { password: 'short' }]) {
  assert.equal(app.accountSchema.safeParse({ ...account, ...patch }).success, false, JSON.stringify(patch));
}
const answers = { submissionId: crypto.randomUUID(), pathway: 'scholarship', experience: 'Just starting', story: 'I want to learn how to use AI on real work, build a small portfolio, and a scholarship would let me join.' };
assert.ok(app.answersSchema.safeParse(answers).success);
for (const patch of [{ pathway: 'unknown' }, { experience: 'Expert' }, { story: 'too short' }, { submissionId: 'nope' }]) {
  assert.equal(app.answersSchema.safeParse({ ...answers, ...patch }).success, false, JSON.stringify(patch));
}
const payload = app.toWebhookPayload({ ...answers, fullName: 'Test Learner', email: 'test@example.com', phone: '+92 300 1234567', country: 'Pakistan' }, 'agentix.test');
assert.deepEqual(Object.keys(payload), ['submissionId', 'submittedAt', 'fullName', 'email', 'phone', 'country', 'pathway', 'experience', 'story', 'source']);
assert.equal(payload.pathway, 'Scholarship');

// --- /api/applications: needs a signed-in member, saves to MySQL, forwards to n8n
process.env.APP_URL = 'https://agentix.example';
process.env.N8N_WEBHOOK_URL = 'https://n8n.example/webhook/agentix-application';
let inserted = [], webhookCalls = [], dbFails = false, webhookStatus = 200;
const learner = { id: 'm-1', full_name: 'Test Learner', email: 'test@example.com', phone: '+92 300 1234567', country: 'Pakistan', status: 'pending' };
let member = learner;
const db = { prepare: (sql) => ({ bind: (...values) => ({ run: async () => { if (dbFails) throw new Error('db down'); inserted.push({ sql, values }); return { meta: { changes: 1 } }; } }) }) };
globalThis.fetch = async (url, init) => { webhookCalls.push({ url, body: JSON.parse(init.body), headers: init.headers }); return { ok: webhookStatus < 400, status: webhookStatus }; };
const route = load('app/api/applications/route.ts', {
  '@/lib/data': { database: () => db, sameOrigin: (r) => r.headers.get('origin') === 'https://agentix.example' },
  '@/lib/application': app,
  '@/lib/request': load('lib/request.ts'),
  '@/lib/database': { ensureSchemaOnce: async () => ({ ok: true, at: 0 }) },
  '@/lib/members': { currentMember: async () => member },
});
const post = (body, origin = 'https://agentix.example') => route.POST(new Request('https://agentix.example/api/applications', { method: 'POST', body: JSON.stringify(body), headers: { origin } }));

assert.equal((await post(answers, 'https://evil.example')).status, 403);
member = null; assert.equal((await post(answers)).status, 401, 'must be signed in'); member = learner;
assert.equal((await post({ ...answers, story: 'short' })).status, 400);
let r = await post(answers); assert.equal(r.status, 201); assert.equal((await r.json()).reference, answers.submissionId);
assert.equal(inserted.length, 1); assert.match(inserted[0].sql, /member_id/); assert.ok(inserted[0].values.includes('m-1')); assert.ok(inserted[0].values.includes(answers.story));
assert.equal(webhookCalls.length, 1); assert.equal(webhookCalls[0].body.email, 'test@example.com'); assert.equal(webhookCalls[0].body.fullName, 'Test Learner');
// identity cannot be spoofed from the body
r = await post({ ...answers, email: 'evil@example.com', fullName: 'Mallory' }); assert.equal(webhookCalls.at(-1).body.email, 'test@example.com');
// honeypot: nothing stored, nothing sent, still "success"
const before = [inserted.length, webhookCalls.length];
r = await post({ ...answers, website: 'http://spam' }); assert.equal(r.status, 201); assert.deepEqual([inserted.length, webhookCalls.length], before);
// n8n down: still saved, still 201
webhookStatus = 500; r = await post(answers); assert.equal(r.status, 201);
// db down but n8n up: still 201
webhookStatus = 200; dbFails = true; r = await post(answers); assert.equal(r.status, 201);
// both down: 503
webhookStatus = 500; r = await post(answers); assert.equal(r.status, 503);
// secret header travels when configured
dbFails = false; webhookStatus = 200; process.env.N8N_WEBHOOK_SECRET = 'shh'; await post(answers); assert.equal(webhookCalls.at(-1).headers['X-Agentix-Secret'], 'shh');

console.log('Passed: account + answers schemas, honeypot, webhook payload, and the signed-in application route (MySQL + n8n fallbacks).');
