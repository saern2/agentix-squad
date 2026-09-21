import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { checkPassword, createMemberSession, hashPassword, memberAuthConfigured, passwordVersion, readMemberSession, temporaryPassword, MEMBER_SESSION_SECONDS } from '../lib/member-session.ts';

process.env.SESSION_SECRET = randomBytes(48).toString('hex');
assert(memberAuthConfigured());

// passwords
const hash = await hashPassword('correct horse battery');
assert.match(hash, /^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/);
assert(await checkPassword('correct horse battery', hash));
assert.equal(await checkPassword('wrong', hash), false);
assert.equal(await checkPassword('anything', 'garbage'), false);
assert.match(temporaryPassword(), /^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/);

// sessions
const now = Date.now(), id = crypto.randomUUID();
const token = createMemberSession(id, hash, now);
assert.deepEqual(readMemberSession(token, now + 1000), { id, ver: passwordVersion(hash) });
assert.equal(readMemberSession(token, now + MEMBER_SESSION_SECONDS * 1000), null, 'expired');
assert.equal(readMemberSession(token + 'x', now), null, 'tampered signature');
assert.equal(readMemberSession('nope', now), null);
const [, sig] = token.split('.');
assert.equal(readMemberSession(Buffer.from(JSON.stringify({ id: 'other', exp: now + 10000, ver: 'v' })).toString('base64url') + '.' + sig, now), null, 'forged body');
// password change invalidates old cookies
const newHash = await hashPassword('new password 123');
assert.notEqual(readMemberSession(token, now).ver, passwordVersion(newHash));
// secret rotation invalidates everything
process.env.SESSION_SECRET = randomBytes(48).toString('hex');
assert.equal(readMemberSession(token, now), null);

console.log('Passed: member password hashing, session signing, expiry, tampering and rotation.');
