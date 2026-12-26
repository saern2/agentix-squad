import { notCharging, price, terms } from '@/lib/offer';
import { isKnown, paymentsOpen } from '@/lib/facts';
import { Fact, Known } from './bits';

export const levels = [
  { name: 'The Peak', who: 'Experts who have done it', gives: 'The shortcut, the honest review, the warning before a wrong turn.', gets: 'People who act on advice, fresh builds to look at, and a name for helping others up.' },
  { name: 'The Climb', who: 'Intermediates building now', gives: 'Work in progress, feedback on other people’s builds, a hand to whoever is one step below.', gets: 'Expert opinion on the next step, and people at the same height to compare notes with.' },
  { name: 'Base Camp', who: 'Beginners, welcome', gives: 'Weekly effort, honest questions, and notes on what was confusing.', gets: 'A clear first route, and people to ask before a week is lost.' },
];

export const week: { what: string; detail: string; when: React.ReactNode }[] = [
  { what: 'Live session', detail: 'Training or time with an expert, working on something real.', when: isKnown('sessionCadence') && <Fact id="sessionCadence" /> },
  { what: 'Project feedback', detail: 'Post what you are building and have it reviewed.', when: isKnown('feedbackTime') && <Fact id="feedbackTime" /> },
  { what: 'WhatsApp community', detail: 'Ask when you are stuck. Answer when you are not.', when: 'Any day' },
  { what: 'Showcase', detail: 'Members show what they made, how it works and what they would change.', when: isKnown('showcaseCadence') && <Fact id="showcaseCadence" /> },
];

export const phases = [
  { name: 'Foundations', body: 'Choose a goal and learn the basics that serve it. You do not need to try every new tool.', build: 'One task you already do, done with AI and checked by you.' },
  { name: 'Useful workflows', body: 'Take research, writing or a repetitive job and make it dependable.', build: 'A workflow you use yourself, with notes on what worked and what did not.' },
  { name: 'Projects to share', body: 'Finish something other people can look at, and explain your choices.', build: 'A project with its process written down, ready for your portfolio.' },
];

export type Faq = { id: string; q: string; a: React.ReactNode };
export const faqs: Faq[] = [
  { id: 'cost', q: 'What does it cost, and when do I pay?', a: <><p>{terms.billing}</p>{!paymentsOpen && <p>{notCharging}</p>}<Known id="taxes"><p>Taxes and fees: <Fact id="taxes" />.</p></Known></> },
  { id: 'renewal', q: 'Does it renew?', a: <p>{terms.renewal}</p> },
  { id: 'refund', q: 'What if it is not for me?', a: <><p>{terms.guarantee}</p><p>{terms.cancellation}</p></> },
  { id: 'time', q: 'How much time does it take?', a: <p><Known id="hoursPerWeek">Plan for <Fact id="hoursPerWeek" />. </Known>Some time every week. The application asks how many hours you have. The trade is time for time: people with no hours to give get little out of it.</p> },
  { id: 'level', q: 'Do I need to know AI already?', a: <p>No. Members range from beginners to experts, and the mix is the point. Tell us where you are starting from when you apply.</p> },
  { id: 'language', q: 'Which language and timezone?', a: <p>Everything runs in English and members can join from any country.<Known id="sessionCadence"> Live sessions: <Fact id="sessionCadence" />.</Known></p> },
  { id: 'scholarship', q: 'How does the scholarship work?', a: <><p>{terms.scholarship}</p><p>It covers <Fact id="scholarshipCoverage" />. {terms.scholarshipLength}</p></> },
  { id: 'decision', q: 'When will I hear back?', a: <p>A person reads your application and replies by email within <Fact id="reviewTime" />, whatever the decision.</p> },
  { id: 'after', q: 'What happens after I am approved?', a: <p>{paymentsOpen ? 'On the annual plan you receive a payment link with the full terms before any card details.' : notCharging} On a scholarship you receive the scholarship terms to accept, and then the member area and your courses open.</p> },
  { id: 'jobs', q: 'Will this get me a job or clients?', a: <p>We do not promise that. You leave with work you can show and explain, and people who have seen you do it.</p> },
];

export const planCards = {
  annual: { price, includes: ['Member area and course library', 'Live sessions and expert opinion', 'Feedback on your projects', 'WhatsApp community', 'Portfolio and personal-brand development'] },
};
