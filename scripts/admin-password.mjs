// Prints ADMIN_PASSWORD_HASH and SESSION_SECRET for the hosting environment.
//   npm run admin:password                  → asks for the password (hidden input)
//   npm run admin:password -- "My password"  → uses the given password (no prompt)
import { randomBytes, scryptSync } from 'node:crypto';

const MIN = 14;
function finish(password) {
  if (password.length < MIN) { console.error(`\nPassword is too short: use at least ${MIN} characters.`); process.exit(1); }
  const salt = randomBytes(16).toString('hex');
  console.log('\nSet these privately in Hostinger environment variables:');
  console.log('ADMIN_PASSWORD_HASH=scrypt:' + salt + ':' + scryptSync(password, salt, 64).toString('hex'));
  console.log('SESSION_SECRET=' + randomBytes(48).toString('hex'));
  console.log('\nKeep these out of Git. Sign in at /admin/login with ADMIN_EMAIL and the password you just used.');
  process.exit(0);
}

const given = process.argv.slice(2).join(' ').trim();
if (given) finish(given);
if (!process.stdin.isTTY) throw Error('Run this command in an interactive terminal, or pass the password as an argument.');
process.stdout.write(`Choose an admin password (at least ${MIN} characters): `);
process.stdin.setRawMode(true); process.stdin.resume(); process.stdin.setEncoding('utf8');
let password = '';
process.stdin.on('data', (chunk) => {
  for (const char of chunk) {
    if (char === '') { process.stdin.setRawMode(false); process.exit(1); }
    if (char === '\r' || char === '\n') { process.stdin.setRawMode(false); process.stdin.pause(); finish(password); }
    if (char === '' || char === '\b') { password = password.slice(0, -1); continue; }
    if (password.length < 256) password += char;
  }
});
