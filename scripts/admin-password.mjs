import { randomBytes, scryptSync } from 'node:crypto';
if(!process.stdin.isTTY)throw Error('Run this command in an interactive terminal.');
process.stdout.write('Choose an admin password (at least 14 characters): ');
process.stdin.setRawMode(true);process.stdin.resume();process.stdin.setEncoding('utf8');
let password='';
process.stdin.on('data',chunk=>{
 for(const char of chunk){
  if(char==='\u0003'){process.stdin.setRawMode(false);process.exit(1);}
  if(char==='\r'||char==='\n'){
   process.stdin.setRawMode(false);process.stdin.pause();
   if(password.length<14){console.error('\nPassword is too short. Run this command again.');process.exit(1);}
   const salt=randomBytes(16).toString('hex');
   console.log('\n\nSet these privately in Hostinger environment variables:');
   console.log('ADMIN_PASSWORD_HASH=scrypt:'+salt+':'+scryptSync(password,salt,64).toString('hex'));
   console.log('SESSION_SECRET='+randomBytes(48).toString('hex'));
   console.log('\nKeep these out of Git. Sign in using the password you entered.');process.exit(0);
  }
  if(char==='\u007f'||char==='\b'){password=password.slice(0,-1);continue;}
  if(password.length<256)password+=char;
 }
});
