import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createRequire } from 'node:module';
import * as app from '../lib/application.ts';
const require = createRequire(import.meta.url);
function load(file, modules = {}) {
  const out = {};
  new Function('require', 'exports', ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)((name) => modules[name] ?? require(name), out);
  return out;
}

// --- the questions ------------------------------------------------------------
const good = { ...app.emptyAnswers, level: 'base', goal: 'work', hours: '2to4', start: 'now', build: 'A tool that sorts my customer emails and drafts replies I only need to check before sending.', gives: ['feedback'], pathway: 'scholarship', need: 'student', fullName: 'Test Learner', email: 'test@example.com', country: 'Pakistan', timezone: 'Asia/Karachi', conduct: true };
assert.deepEqual(app.check(good), {});
const bad = { level: 'x', goal: '', hours: 'lots', start: '', build: 'too short', gives: [], pathway: 'vip', need: '', fullName: 'http://spam.example', email: 'wrong', country: '', timezone: 'Mars/Base', link: 'javascript:alert(1)', whatsapp: '12', conduct: false };
for (const [k, v] of Object.entries(bad)) assert.deepEqual(Object.keys(app.check({ ...good, [k]: v })), [k], k);
assert.deepEqual(app.check({ ...good, pathway: 'paid', need: '' }), {}, 'need is asked only for a scholarship');
assert.deepEqual(Object.keys(app.check(app.emptyAnswers, app.steps[0].fields)), ['level', 'goal', 'hours'], 'a step reports only its own questions');
assert.deepEqual(new Set(app.steps.flatMap((s) => s.fields)), new Set(Object.keys(good).filter((k) => k !== 'weekly')), 'every answer belongs to a step');
for (const junk of [null, 'x', 7, [], { gives: 'feedback', email: {}, build: 9, conduct: 'yes' }]) { const c = app.clean(junk); assert.equal(c.conduct, false); assert.deepEqual(c.gives, []); assert.equal(c.build, ''); }
assert.equal(app.clean({ email: ' TEST@Example.com ' }).email, 'test@example.com');
assert(app.check(app.clean({ ...good, build: 'x'.repeat(5000) })).build, 'an over-long answer is refused, not cut silently');

// The Google Sheet keeps its ten columns, and never receives the scholarship reason.
const id = crypto.randomUUID(), payload = app.toWebhookPayload(id, good, 'agentix.test');
assert.deepEqual(Object.keys(payload), ['submissionId', 'submittedAt', 'fullName', 'email', 'phone', 'country', 'pathway', 'experience', 'story', 'source']);
assert.equal(payload.pathway, 'Scholarship'); assert.equal(app.toWebhookPayload(id, { ...good, pathway: 'paid' }, '').pathway, 'Annual plan ($1,000/year)');
assert.doesNotMatch(JSON.stringify(payload), /student/i); assert(payload.story.includes(good.build));

// --- the route ------------------------------------------------------------------
process.env.APP_URL = 'https://agentix.example'; process.env.N8N_WEBHOOK_URL = 'https://n8n.example/webhook/agentix-application';
let rows = new Map(), hooks = [], mails = [], counted = [], subs = [], later = [], dbFails = false, hookStatus = 200, allowed = true, started = Date.now() - 60_000;
const db = { prepare: (sql) => ({ bind: (...v) => ({ first: async () => { if (dbFails) throw new Error('db down'); return rows.get(v[0]) ?? null; }, run: async () => { if (dbFails) throw new Error('db down'); rows.set(v[0], { sql, v, decide_by: v.at(-1) }); } }) }) };
globalThis.fetch = async (url, init) => { hooks.push({ body: JSON.parse(init.body), headers: init.headers }); return { ok: hookStatus < 400, status: hookStatus }; };
const templates = { received: (i, a) => ({ subject: i, text: a.email }) };
const route = load('app/api/applications/route.ts', {
  'next/server': { after: (f) => later.push(f) }, '@/lib/data': { database: () => db, sameOrigin: (r) => r.headers.get('origin') === 'https://agentix.example' },
  '@/lib/application': app, '@/lib/request': load('lib/request.ts'), '@/lib/database': { ensureSchemaOnce: async () => ({ ok: true }) },
  '@/lib/limits': { allowForm: async () => allowed, tooMany: () => new Response('{}', { status: 429 }) }, '@/lib/links': { unsign: (_p, v) => (v === 'signed' ? String(started) : null) },
  '@/lib/email': { emailProvider: () => 'n8n', sendEmail: async (...a) => { mails.push(a); return true; } }, '@/lib/email-templates': templates,
  '@/lib/subscribers': { subscribe: async (...a) => { subs.push(a); } }, '@/lib/count': { count: async (...a) => { counted.push(a.join(' ')); } },
});
const post = async (over = {}, origin = 'https://agentix.example') => { const r = await route.POST(new Request('https://agentix.example/api/applications', { method: 'POST', headers: { origin }, body: JSON.stringify({ id, started: 'signed', answers: good, ...over }) })); await Promise.all(later.splice(0).map((f) => f())); return { status: r.status, ...(await r.json()) }; };
console.error = () => {};
assert.equal((await post({}, 'https://evil.example')).status, 403);
assert.equal((await post({ id: 'nope' })).status, 400);
assert.equal((await post({ started: 'forged' })).status, 400);
started = Date.now(); assert.equal((await post()).status, 400, 'instant submissions are refused'); started = Date.now() - 60_000;
let r = await post({ answers: { ...good, email: 'x', build: '' } }); assert.equal(r.status, 400); assert.deepEqual(Object.keys(r.errors).sort(), ['build', 'email']);
r = await post({ website: 'http://spam' }); assert.equal(r.status, 201); assert.deepEqual([rows.size, hooks.length, mails.length], [0, 0, 0], 'honeypot stores and sends nothing');
allowed = false; assert.equal((await post()).status, 429); allowed = true; assert.equal(rows.size, 0);

r = await post({ answers: { ...good, weekly: true, status: 'accepted' }, origins: { utm_source: 'youtube', evil: 'x' } });
assert.equal(r.status, 201); assert.equal(r.reference, app.referenceOf(id)); assert(Math.abs(r.decideBy - Date.now() - 48 * 3600_000) < 5000);
const details = JSON.parse(rows.get(id).v.at(-2)); assert.deepEqual(details.origins, { utm_source: 'youtube' }); assert.equal(details.answers.need, 'student'); assert.equal(details.answers.status, undefined);
assert.deepEqual([hooks.length, mails.length, subs.length], [1, 1, 1]); assert.equal(mails[0][1], 'test@example.com');
assert.deepEqual(counted, ['apply_submit scholarship', 'scholarship_submit']);
r = await post(); assert.equal(r.status, 201); assert.deepEqual([rows.size, hooks.length, mails.length], [1, 1, 1], 'a retry sends nothing twice');

const fresh = () => post({ id: crypto.randomUUID() });
hookStatus = 500; assert.equal((await fresh()).status, 201, 'n8n down: our copy is enough');
dbFails = true; assert.equal((await fresh()).status, 503, 'both down: say so');
hookStatus = 200; assert.equal((await fresh()).status, 201, 'database down: the Sheet has it');
dbFails = false; process.env.N8N_WEBHOOK_SECRET = 'shh'; await fresh(); assert.equal(hooks.at(-1).headers['X-Agentix-Secret'], 'shh');
console.log('Passed: application questions, Sheet columns, spam checks, retries and fallbacks.');
