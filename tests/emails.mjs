import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createRequire } from 'node:module';
import * as t from '../lib/email-templates.ts';
import { decisions, emptyAnswers } from '../lib/application.ts';
import { price, terms } from '../lib/offer.ts';
import { facts } from '../lib/facts.ts';
const require = createRequire(import.meta.url);

const a = { ...emptyAnswers, level: 'base', goal: 'work', hours: '2to4', start: 'now', build: 'A site. See https://spam.example/x and spam.example.com now', gives: ['feedback'], pathway: 'scholarship', need: 'student', fullName: 'Ada <b>L</b>', email: 'a@example.test', country: 'PK', timezone: 'Asia/Karachi', conduct: true };
const id = crypto.randomUUID(), row = { id, name: 'Ada L', build: 'A site.', timezone: 'Asia/Karachi' };
const received = t.received(id, a, Date.UTC(2026, 11, 28, 7, 0));
assert.match(received.subject, /AX-[0-9A-F]{8}/); assert.match(received.text, /Monday,? 28 December/); assert.match(received.text, /12:00/, 'deadline in the applicant’s timezone');
assert.doesNotMatch(received.text, /spam\.example/, 'echoed answers carry no links'); assert.doesNotMatch(received.text, /student/i, 'the scholarship reason is not repeated by email');
assert.match(received.text, /nothing to pay now/);

// Terms are the exact shared wording, and every email can be answered by a person.
const mail = Object.fromEntries(decisions.map((d) => [d, t.decided(d, row, { note: 'Loved the email idea.', link: 'https://x.test/set-password#scholarship=abc', decideBy: Date.now() })]));
for (const k of ['billing', 'guarantee', 'renewal', 'cancellation']) assert(mail.accept_paid.text.includes(terms[k]), k);
for (const k of ['scholarshipLength', 'scholarshipPromise']) assert(mail.accept_scholarship.text.includes(terms[k]), k);
assert(mail.accept_scholarship.text.includes('#scholarship=abc'));
for (const m of [received, ...Object.values(mail)]) { assert(m.text.includes(facts.supportEmail.value)); assert.doesNotMatch(m.text, /undefined|null|\[VERIFY/); assert.equal(m.text.split('$1,000').length, m.text.split(price).length); }
for (const m of Object.values(mail)) assert(m.text.includes('Loved the email idea.'));
for (const m of [mail.waitlist, mail.decline]) assert.doesNotMatch(m.text, /competi|high volume|many strong|limited (places|seats)/i, 'no invented scarcity');
const html = t.toHtml(`${received.text}\n\n<script>x</script> https://x.test/a#b=c`);
assert.doesNotMatch(html, /<script|<b>/); assert.match(html, /<a href="https:\/\/x\.test\/a#b=c"/);

// Which service sends, and what happens when it fails.
let calls = [], records = [], status = 200;
globalThis.fetch = async (url, init) => { calls.push({ url, ...init, body: JSON.parse(init.body) }); return { ok: status < 400, status }; };
const out = {}, mods = { './database': { database: () => ({ prepare: () => ({ bind: (...v) => ({ run: async () => records.push(v) }) }) }) }, './facts': { facts }, './email-templates': t };
new Function('require', 'exports', ts.transpileModule(fs.readFileSync('lib/email.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)((n) => mods[n] ?? require(n), out);
console.error = () => {};
for (const k of ['RESEND_API_KEY', 'EMAIL_FROM', 'N8N_EMAIL_WEBHOOK_URL', 'N8N_WEBHOOK_SECRET']) delete process.env[k];
assert.equal(out.emailProvider(), null); assert.equal(await out.sendEmail('received', 'a@example.test', received), false); assert.equal(calls.length, 0);
process.env.N8N_EMAIL_WEBHOOK_URL = 'https://n8n.example/webhook/agentix-email'; assert.equal(out.emailProvider(), null, 'n8n is not used without a secret');
process.env.N8N_WEBHOOK_SECRET = 's'; assert.equal(await out.sendEmail('received', 'a@example.test', received, id), true);
assert.equal(calls[0].headers['X-Agentix-Secret'], 's'); assert.deepEqual(Object.keys(calls[0].body), ['id', 'to', 'replyTo', 'subject', 'text', 'html']);
process.env.RESEND_API_KEY = 'k'; process.env.EMAIL_FROM = 'Agentix <x@example.test>'; status = 500;
assert.equal(await out.sendEmail('received', 'a@example.test', received), false); assert.equal(calls[1].url, 'https://api.resend.com/emails'); assert.equal(records.at(-1)[4], 'failed');
assert(!JSON.stringify(records).includes('90 days'), 'email content is not stored');

// The n8n workflow answers on every path and requires the shared secret as an n8n credential.
const wf = JSON.parse(fs.readFileSync('n8n/agentix-emails-workflow.json', 'utf8')), names = new Set(wf.nodes.map((n) => n.name));
for (const [from, c] of Object.entries(wf.connections)) { assert(names.has(from)); for (const o of c.main) for (const x of o) assert(names.has(x.node)); }
const ends = (n) => (wf.connections[n]?.main ?? []).flatMap((o) => { assert(o.length, `${n} has an unconnected output`); return o.flatMap((x) => { const e = ends(x.node); return e.length ? e : [x.node]; }); });
assert.equal(wf.nodes.find((n) => n.name === 'Webhook').parameters.authentication, 'headerAuth'); assert.equal(ends('Webhook').length, 3); assert(ends('Webhook').every((n) => n.startsWith('Respond')));
console.log('Passed: email wording, shared terms, link stripping, Resend and n8n delivery, n8n workflow paths.');
