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

// --- three-question schema -------------------------------------------------
const app = load('lib/application.ts');
const valid = { submissionId: crypto.randomUUID(), fullName: 'Test Learner', email: 'TEST@example.com', phone: '+92 300 1234567', country: 'Pakistan', pathway: 'scholarship', experience: 'Just starting', story: 'I want to learn how to use AI on real work, build a small portfolio, and a scholarship would let me join.' };
assert.equal(app.applicationSchema.parse(valid).email, 'test@example.com');
for (const patch of [{ fullName: 'A' }, { email: 'wrong' }, { phone: '123' }, { country: '' }, { pathway: 'unknown' }, { experience: 'Expert' }, { story: 'too short' }]) {
  assert.equal(app.applicationSchema.safeParse({ ...valid, ...patch }).success, false, JSON.stringify(patch));
}
assert.equal(app.applicationSchema.safeParse({ ...valid, pathway: 'paid', phone: '03001234567' }).success, true);
const payload = app.toWebhookPayload(app.applicationSchema.parse(valid), 'agentix.test');
assert.deepEqual(Object.keys(payload), ['submissionId', 'submittedAt', 'fullName', 'email', 'phone', 'country', 'pathway', 'experience', 'story', 'source']);
assert.equal(payload.pathway, 'Scholarship');

// --- /api/applications: saves to MySQL and forwards to n8n -----------------
process.env.APP_URL = 'https://agentix.example';
process.env.N8N_WEBHOOK_URL = 'https://n8n.example/webhook/agentix-application';
let inserted = [], webhookCalls = [], dbFails = false, webhookStatus = 200;
const db = { prepare: (sql) => ({ bind: (...values) => ({ run: async () => { if (dbFails) throw new Error('db down'); inserted.push({ sql, values }); return { meta: { changes: 1 } }; } }) }) };
globalThis.fetch = async (url, init) => { webhookCalls.push({ url, body: JSON.parse(init.body), headers: init.headers }); return { ok: webhookStatus < 400, status: webhookStatus }; };
const route = load('app/api/applications/route.ts', { '@/lib/data': { database: () => db, sameOrigin: (r) => r.headers.get('origin') === 'https://agentix.example' }, '@/lib/application': app, '@/lib/request': load('lib/request.ts'), '@/lib/database': { ensureSchemaOnce: async () => ({ ok: true, at: 0 }) } });
const post = (body, origin = 'https://agentix.example') => route.POST(new Request('https://agentix.example/api/applications', { method: 'POST', body: JSON.stringify(body), headers: { origin } }));

assert.equal((await post(valid, 'https://evil.example')).status, 403);
assert.equal((await post({ ...valid, story: 'short' })).status, 400);
let r = await post(valid); assert.equal(r.status, 201); assert.equal((await r.json()).reference, valid.submissionId);
assert.equal(inserted.length, 1); assert.match(inserted[0].sql, /ON DUPLICATE KEY UPDATE/); assert.ok(inserted[0].values.includes(valid.story));
assert.equal(webhookCalls.length, 1); assert.equal(webhookCalls[0].body.email, 'test@example.com'); assert.equal(webhookCalls[0].body.pathway, 'Scholarship');
// honeypot: nothing stored, nothing sent, still "success"
r = await post({ ...valid, website: 'http://spam' }); assert.equal(r.status, 201); assert.equal(inserted.length, 1); assert.equal(webhookCalls.length, 1);
// n8n down: still saved, still 201
webhookStatus = 500; r = await post(valid); assert.equal(r.status, 201); assert.equal(inserted.length, 2);
// db down but n8n up: still 201
webhookStatus = 200; dbFails = true; r = await post(valid); assert.equal(r.status, 201); assert.equal(webhookCalls.length, 3);
// both down: 503
webhookStatus = 500; r = await post(valid); assert.equal(r.status, 503);
// secret header travels when configured
dbFails = false; webhookStatus = 200; process.env.N8N_WEBHOOK_SECRET = 'shh'; await post(valid); assert.equal(webhookCalls.at(-1).headers['X-Agentix-Secret'], 'shh');

console.log('Passed: three-question schema, honeypot, webhook payload, and application route (MySQL + n8n fallbacks).');
