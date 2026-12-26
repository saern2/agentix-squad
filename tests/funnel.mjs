// The whole funnel against a running LOCAL server and a throwaway database, with emails caught here.
// Start the site with N8N_EMAIL_WEBHOOK_URL=http://127.0.0.1:3999/email N8N_WEBHOOK_URL=http://127.0.0.1:3999/sheet
// N8N_WEBHOOK_SECRET=test ADMIN_EMAIL=admin@example.test ADMIN_PASSWORD=local-test-password, then: BASE_URL=http://localhost:3100 npm run test:funnel
import assert from 'node:assert/strict';
import http from 'node:http';
import { emptyAnswers } from '../lib/application.ts';
import { terms } from '../lib/offer.ts';
const B = process.env.BASE_URL || 'http://localhost:3000', run = Date.now(), password = 'local-test-password';
assert(/^http:\/\/(localhost|127\.0\.0\.1)[:/]?/.test(B), 'This test writes data. It only runs against a local server.');

const mails = [], sheet = [];
const sink = http.createServer((q, s) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { assert.equal(q.headers['x-agentix-secret'], 'test'); (q.url === '/email' ? mails : sheet).push(JSON.parse(b)); s.end('{}'); }); }).listen(3999, '127.0.0.1');
const until = async (f, what) => { for (let i = 0; i < 80; i++) { const v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 100)); } assert.fail(`Timed out: ${what}`); };
const mail = (to, re) => until(() => mails.find((m) => m.to === to && re.test(m.subject)), `email ${re} to ${to}`);
const hash = (m, key) => m.text.match(new RegExp(`#${key}=([\\w.-]+)`))[1];
const jar = () => { const c = {}; return async (path, body, method = body ? 'POST' : 'GET') => { const r = await fetch(B + path, { method, redirect: 'manual', headers: { origin: B, ...(body ? { 'Content-Type': 'application/json' } : {}), cookie: Object.entries(c).map((x) => x.join('=')).join('; ') }, body: body && JSON.stringify(body) }); for (const s of r.headers.getSetCookie()) { const [k, ...v] = s.split(';')[0].split('='); c[k] = v.join('='); } const text = await r.text(); let json = {}; try { json = JSON.parse(text); } catch {} return { status: r.status, location: r.headers.get('location'), text, ...json }; }; };
const admin = jar(), anon = jar();
let started; const token = async () => (started ??= (await anon('/apply')).text.match(/\d{13}\.[\w-]{43}/)[0]);
const answers = (who, pathway, over = {}) => ({ ...emptyAnswers, level: 'base', goal: 'work', hours: '2to4', start: 'now', build: `Run ${run}: a tool that sorts customer emails and drafts replies for me to check.`, gives: ['feedback'], pathway, need: pathway === 'scholarship' ? 'student' : '', fullName: `${who} Test`, email: `${who}${run}@example.test`.toLowerCase(), country: 'Pakistan', timezone: 'Asia/Karachi', conduct: true, ...over });

try {
  await token(); await new Promise((r) => setTimeout(r, 4100));
  const apply = async (a) => { const id = crypto.randomUUID(), body = { id, started, answers: a, origins: { utm_source: 'test' } }, r = await anon('/api/applications', body); assert.equal(r.status, 201, r.text); return { id, body, ...r }; };
  const [ada, bo, cy] = await Promise.all([apply(answers('Ada', 'scholarship', { weekly: true })), apply(answers('Bo', 'paid')), apply(answers('Cy', 'unsure'))]);
  const to = (n) => `${n}${run}@example.test`;
  const confirmation = await mail(to('ada'), /We have your application/);
  assert(confirmation.text.includes(ada.reference) && confirmation.text.includes(`Run ${run}`));
  await until(() => sheet.filter((s) => s.email.includes(run)).length === 3, 'three Sheet rows'); assert(!JSON.stringify(sheet).includes('student'));
  assert.equal((await anon('/api/applications', ada.body)).reference, ada.reference); await new Promise((r) => setTimeout(r, 400));
  assert.equal(mails.filter((m) => m.to === to('ada') && /We have/.test(m.subject)).length, 1, 'a retry sends one confirmation');

  // Save and finish later
  const later = `later${run}@example.test`;
  assert.equal((await anon('/api/applications/draft', { email: later, answers: answers('Dee', 'paid', { build: 'half' }) })).status, 200);
  const resumed = await anon('/api/applications/resume', { token: hash(await mail(later, /Continue/), 'resume') });
  assert.equal(resumed.answers.build, 'half'); assert.equal(resumed.answers.conduct, false, 'agreement is never pre-ticked');
  assert.equal((await anon('/api/applications/resume', { token: 'x'.repeat(43) })).status, 404);

  // Weekly email: confirm, then stop
  const c = hash(await mail(to('ada'), /Confirm your weekly/), 'confirm');
  assert.equal((await anon('/api/weekly/manage', { action: 'stop', token: c })).status, 404, 'a confirm link cannot be used to stop');
  const { stop } = await anon('/api/weekly/manage', { action: 'confirm', token: c }); assert(stop);
  assert.equal((await anon('/api/weekly/manage', { action: 'stop', token: stop })).status, 200);
  for (let i = 0; i < 3; i++) assert.equal((await anon('/api/weekly', { email: `w${run}@example.test` })).status, 200);
  assert.equal((await anon('/api/weekly', { email: `w${run}@example.test` })).status, 429, 'one address cannot be flooded');

  // Admin: everything is closed without a sign-in
  for (const [p, b, m] of [['/api/admin'], ['/api/admin/activity'], ['/api/admin/mfa'], ['/api/admin/members'], ['/api/admin/decide', { action: 'preview' }], ['/api/admin', { action: 'lms', open: true }, 'PATCH'], ['/api/admin/mfa', { action: 'start', password }]]) assert.equal((await anon(p, b, m)).status, 403, p);
  assert.equal((await admin('/api/auth/login', { email: 'admin@example.test', password })).status, 200);
  const rows = (await admin('/api/admin?pathway=open')).applications; assert(rows.some((r) => r.id === ada.id));
  const decide = (id, decision, action = 'send') => admin('/api/admin/decide', { action, id, decision, note: 'A personal line.' });
  const preview = await decide(ada.id, 'accept_scholarship', 'preview'); assert(preview.text.includes('A personal line.')); assert.equal(mails.filter((m) => /approved/.test(m.subject)).length, 0, 'a preview sends nothing');
  assert.equal((await admin('/api/admin', { action: 'review', id: ada.id, status: 'declined', notes: '' }, 'PATCH')).status, 409, 'no silent decisions');
  assert.equal((await admin('/api/admin', { action: 'review', id: ada.id, status: 'reviewing', notes: 'n' }, 'PATCH')).status, 200);

  // Scholarship: accept, terms, account, courses
  await admin('/api/admin', { action: 'lms', open: true }, 'PATCH');
  assert.equal((await decide(ada.id, 'accept_scholarship')).emailed, true);
  const invite = hash(await mail(to('ada'), /scholarship is approved/), 'scholarship'), member = jar();
  assert.equal((await member('/api/members/set-password', { token: invite, password: 'first-password' })).needsTerms, true);
  assert.equal((await member('/api/members/set-password', { token: invite, password: 'first-password', acceptTerms: true })).status, 200);
  assert.equal((await anon('/api/members/set-password', { token: invite, password: 'other-password', acceptTerms: true })).status, 410, 'the link works once');
  const course = (await admin('/api/admin/courses', { title: `Course ${run}`, description: 'd', thumbnail_url: '', drive_url: 'https://drive.google.com/drive/folders/abc', is_published: true, sort_order: 0 })).id;
  assert.match((await member(`/api/members/open?id=${course}`)).location, /locked/);
  await admin('/api/admin/courses/access', { courseId: course, emails: to('ada') });
  assert.match((await member(`/api/members/open?id=${course}`)).location, /^https:\/\/drive/); assert.match((await member('/learn')).text, new RegExp(`Course ${run}`));
  assert.equal((await decide(ada.id, 'decline')).status, 409, 'an accepted person is not declined by accident');
  assert.equal((await admin('/api/admin', { action: 'review', id: ada.id, status: 'new', notes: '' }, 'PATCH')).status, 409, 'saving notes on a stale page does not undo an acceptance');

  // Forgot password, for someone real and someone unknown
  assert.deepEqual([(await anon('/api/members/forgot', { email: to('ada') })).text, 200], [(await anon('/api/members/forgot', { email: `nobody${run}@example.test` })).text, 200]);
  assert.equal((await anon('/api/members/set-password', { token: hash(await mail(to('ada'), /new password/), 'token'), password: 'second-password' })).status, 200);
  assert.equal((await member('/learn')).status, 307, 'other devices are signed out');
  const back = jar(); assert.equal((await back('/api/members/login', { email: to('ada'), password: 'second-password' })).status, 200);
  assert.equal((await back('/api/members/password', { current: 'second-password', password: 'third-password' })).status, 200);
  assert(!mails.some((m) => m.to.startsWith('nobody')));

  // Annual plan: exact terms, and no account before payment
  assert.equal((await admin('/api/admin/decide', { action: 'open_account', id: bo.id })).status, 409);
  await decide(bo.id, 'accept_paid'); const offer = await mail(to('bo'), /You are approved/); for (const k of ['billing', 'guarantee', 'renewal', 'cancellation']) assert(offer.text.includes(terms[k]));
  assert(!(await admin('/api/admin/members')).members.some((m) => m.email === to('bo')));
  assert.equal((await admin('/api/admin/decide', { action: 'open_account', id: bo.id })).emailed, true); await mail(to('bo'), /account is ready/);
  // Delay, then decline; then delete
  await decide(cy.id, 'delay'); await mail(to('cy'), /longer/); await decide(cy.id, 'decline'); await mail(to('cy'), /^Your Agentix Squad application$/);
  assert.equal((await admin('/api/admin', { action: 'delete_application', id: cy.id }, 'PATCH')).status, 200);
  assert.equal((await decide(cy.id, 'waitlist')).status, 404);

  // Two-step sign-in
  const { createHmac } = await import('node:crypto');
  const code = (secret, at = Date.now()) => { const bits = [...secret].map((ch) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(ch).toString(2).padStart(5, '0')).join(''), key = Buffer.from(bits.match(/.{8}/g).map((x) => parseInt(x, 2))), n = Buffer.alloc(8); n.writeBigUInt64BE(BigInt(Math.floor(at / 30000))); const h = createHmac('sha1', key).update(n).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0'); };
  assert.equal((await admin('/api/admin/mfa', { action: 'start', password: 'wrong' })).status, 401);
  const setup = await admin('/api/admin/mfa', { action: 'start', password }); assert.match(setup.qr, /^data:image\/png/);
  const used = code(setup.secret), { recovery } = await admin('/api/admin/mfa', { action: 'confirm', code: used }); assert.equal(recovery.length, 8);
  const second = jar(), signIn = (extra) => second('/api/auth/login', { email: 'admin@example.test', password, ...extra });
  let r = await signIn({}); assert.deepEqual([r.status, r.mfa], [401, true]); assert.equal((await second('/admin')).status, 307);
  assert.equal((await signIn({ code: used })).status, 401, 'the code used at set-up cannot be reused');
  assert.equal((await signIn({ code: recovery[0].toLowerCase() })).status, 200); assert.equal((await second('/api/admin/mfa')).recoveryLeft, 7);
  assert.equal((await signIn({ code: recovery[0] })).status, 401, 'a recovery code works once');
  assert.equal((await admin('/api/admin/mfa', { action: 'disable', password, code: recovery[1] })).status, 200);

  // Counting takes names only; the log knows who did what
  assert.equal((await anon('/api/event', { name: 'cta_click', detail: '/faq' })).status, 204);
  for (const b of [{ name: 'apply_submit' }, { name: 'cta_click', detail: 'someone@example.test' }, { name: 'x' }]) assert.equal((await anon('/api/event', b)).status, 400);
  const activity = await admin('/api/admin/activity'), actions = activity.log.map((l) => l.action);
  for (const a of ['admin.sign_in', 'application.accept_scholarship', 'application.accept_paid', 'application.decline', 'application.deleted', 'application.delay', 'course.access_granted', 'admin.two_step_on', 'admin.two_step_off']) assert(actions.includes(a), a);
  assert(activity.events.some((e) => e.name === 'decision_sent')); assert(!JSON.stringify(activity.events).includes('@'));
  const foreign = await fetch(`${B}/api/applications`, { method: 'POST', headers: { origin: 'https://evil.test' }, body: '{}' }); assert.equal(foreign.status, 403);
  await admin('/api/admin/courses', { id: course }, 'DELETE');
  let s; for (let i = 0; i < 11; i++) s = (await anon('/api/members/login', { email: to('bo'), password: `wrong-${i}` })).status; assert.equal(s, 429);
  console.log('Passed: apply, confirm by email, save and resume, weekly email, decisions, accounts, courses, password links, two-step sign-in, limits, log.');
} finally { sink.close(); sink.closeAllConnections(); }
