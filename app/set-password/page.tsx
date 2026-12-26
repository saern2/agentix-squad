import { MemberShell } from '../member-shell';
import { facts } from '@/lib/facts';
import { terms } from '@/lib/offer';
import PasswordForm from './form';

export const metadata = { title: 'Choose your password | Agentix Squad', description: 'Open your Agentix Squad member account.', robots: { index: false, follow: false } };
export default function SetPassword() {
  return <MemberShell><PasswordForm terms={[facts.scholarshipCoverage.value ? `The scholarship covers ${facts.scholarshipCoverage.value}.` : '', terms.scholarshipLength, 'We expect what we expect of every member: take part, give feedback, finish things.', terms.scholarshipPromise].filter(Boolean)} /></MemberShell>;
}
