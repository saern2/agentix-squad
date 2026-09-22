'use client';
import { useState } from 'react';
import { ArrowUpRight, ArrowRight, BookOpen, Workflow, Users, Target, Check, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ApplicationForm from './application-form';
import HeroMedia from './hero-media';
import type { Pathway } from '@/lib/application';
import type { Applicant } from './application-form';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';

const services = [
  { icon: BookOpen, title: 'Follow a clear roadmap', text: 'Start with the basics, choose a goal, and know what to learn next. You do not need to try every new tool.', tags: 'A CLEAR STARTING POINT' },
  { icon: Workflow, title: 'Put ideas into practice', text: 'Try AI on a task you already know: research, writing, or a repetitive workflow. Check the result and improve it.', tags: 'PRACTICE ON REAL TASKS' },
  { icon: Users, title: 'Find your people', text: 'Ask questions, compare notes, and get another perspective when you are stuck. Share what helped you, too.', tags: 'QUESTIONS ARE WELCOME' },
  { icon: Target, title: 'Build work you can show', text: 'Keep a record of what you made, how it works, and what you would change. Let people see how you think.', tags: 'SHOW YOUR PROCESS' },
];

const steps = [
  ['Apply', 'Three questions', 'Who you are, how you want to join, and what you want to build. About two minutes.'],
  ['Review', 'We read it personally', 'We look at your goals, your reasons, and how you plan to take part.'],
  ['Reply', 'You hear from us', 'Selected scholars and annual-plan members get an email with the next step.'],
  ['Learn', 'Your courses unlock', 'Sign in to the member area. Every course you have access to is waiting there.'],
];

const faqs = [
  ['What is Agentix Squad?', 'An AI learning community. You get a roadmap, practical training, project reviews, and people to learn alongside.'],
  ['Do I need to know AI already?', 'No. Tell us where you are starting from and we meet you there. Curiosity and consistency matter more than technical language.'],
  ['What does the annual plan include?', 'The full roadmap, live training, project work, portfolio and personal-brand guidance, and the community, for $1,000 USD a year.'],
  ['Who are scholarships for?', 'Committed learners with clear goals who would not otherwise be able to join. Tell us your situation honestly in the application.'],
  ['How do I access the courses?', 'After approval you sign in to the member area. Each course you have been given access to opens with one click.'],
];

export default function Network({ settings, applicant }: { settings: { headline: string; description: string }; applicant: Applicant | null }) {
  const [menu, setMenu] = useState(false);
  const [pathway, setPathway] = useState<Pathway>('scholarship');
  const choose = (value: Pathway) => {
    setPathway(value);
    document.getElementById('apply')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  return <>
    <a href="#main" className="skip">Skip to content</a>
    <header className="header">
      <a className="brand" href="/" aria-label="Agentix Squad home">
        <span className="brandmark" aria-hidden="true"><img src="/images/agentix-network-logo-128.webp" srcSet="/images/agentix-network-logo-128.webp 128w, /images/agentix-network-logo-256.webp 256w" sizes="(max-width: 360px) 46px, (max-width: 600px) 52px, 60px" width={128} height={128} alt="" decoding="async" /></span>
        <span>agentix<span className="brand-sub">SQUAD</span></span>
      </a>
      <nav className={menu ? 'nav is-open' : 'nav'} aria-label="Main navigation">
        {[['Our vision', '#network'], ['Learning', '#learning'], ['Plans', '#plans'], ['FAQs', '#faq'], [applicant ? 'My courses' : 'Sign in', applicant ? '/learn' : '/login']].map(([name, href]) => <a key={href} href={href} onClick={() => setMenu(false)}>{name}</a>)}
      </nav>
      <a className="nav-cta" href="#apply">Apply <ArrowUpRight size={16} /></a>
      <Button variant="ghost" className="menu" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</Button>
    </header>

    <main id="main">
      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow">AI LEARNING, WITH PEOPLE BESIDE YOU</div>
          <h1>{settings.headline}<br /><em>Make something</em><br /><span>you can show.</span></h1>
          <p>{settings.description}</p>
          <div className="hero-actions">
            <Button asChild className="primary-button"><a href="#apply">Apply in two minutes <ArrowUpRight /></a></Button>
            <a className="text-link" href="#plans">See the plans <ArrowRight size={16} /></a>
          </div>
        </div>
        <HeroMedia />
        <div className="hero-bottom"><span>A PLACE TO ASK, PRACTICE, AND BUILD.</span><a href="#network">SCROLL TO EXPLORE ↓</a></div>
      </section>

      <div className="expertise-strip"><span>WHAT WE WORK ON</span><div>AI foundations</div><span className="star">✦</span><div>Useful workflows</div><span className="star">✦</span><div>Projects to share</div></div>

      <section className="section" id="network">
        <div className="section-heading">
          <div><div className="eyebrow">01 / OUR VISION</div><h2>Learning AI is easier<br /><em>with someone to ask.</em></h2></div>
          <p>There is plenty of AI advice online. A starting point is harder to find. Agentix Squad is built around a simple idea: learn the basics, use them on real projects, and help each other get better.</p>
        </div>
        <div className="services">
          {services.map((s, i) => <a href="#apply" className="service" key={s.title}><div className="service-top"><s.icon size={30} strokeWidth={1.3} /><span>0{i + 1}</span></div><h3>{s.title}</h3><p>{s.text}</p><div className="service-bottom"><span>{s.tags}</span><ArrowUpRight size={22} /></div></a>)}
        </div>
      </section>

      <section className="section learning-section" id="learning">
        <div className="section-heading">
          <div><div className="eyebrow">WHAT LEARNING LOOKS LIKE</div><h2>Learn the skills.<br /><em>Put them to work.</em></h2></div>
          <p>Start with a question you want to answer or a task you want to improve. Work toward a project you can explain and share.</p>
        </div>
        <div className="learning-grid">
          {[['01', 'Choose a starting point', 'Tell us where you are and what you want to do. Focus on the foundations that serve that goal.'], ['02', 'Make a small project', 'Try an idea, test the output, keep notes on what worked. Small, finished projects teach you a lot.'], ['03', 'Share what you learned', 'Walk someone through your project. Explain your choices, ask for feedback, use it on the next one.']].map(([n, title, body]) => <article className="learning-card" key={n}><span>{n}</span><h3>{title}</h3><p>{body}</p></article>)}
        </div>
      </section>

      <section className="section plans-section" id="plans">
        <div className="section-heading">
          <div><div className="eyebrow">TWO WAYS TO BEGIN</div><h2>Choose how<br /><em>you want to begin.</em></h2></div>
          <p>Join the annual plan, or apply for a scholarship. Both lead to the same program and the same community.</p>
        </div>
        <div className="plan-grid">
          <article className="plan-card">
            <span className="plan-kicker">ANNUAL PLAN</span>
            <h3>Learn with the squad</h3>
            <p className="plan-price">$1,000 <span>USD / year</span></p>
            <ul><li>A focused AI learning roadmap</li><li>Live training and practical project work</li><li>Portfolio and personal-brand development</li><li>Community and collaboration</li></ul>
            <Button className="primary-button" onClick={() => choose('paid')}>Join the annual plan <ArrowUpRight /></Button>
          </article>
          <article className="plan-card scholarship-card">
            <span className="plan-kicker">SCHOLARSHIP</span>
            <h3>Apply for support</h3>
            <p>For committed learners who would not otherwise be able to join. Tell us what you want to learn and how you will make time for it.</p>
            <ul><li>Same program, same community</li><li>Reviewed personally</li><li>Decision by email</li></ul>
            <Button className="primary-button" onClick={() => choose('scholarship')}>Apply for a scholarship <ArrowUpRight /></Button>
          </article>
        </div>
      </section>

      <section className="approach section" id="approach">
        <div className="section-heading">
          <div><div className="eyebrow">02 / YOUR PATH INTO THE SQUAD</div><h2>What happens<br /><em>after you apply.</em></h2></div>
          <p>Every application is read by a person, not a filter.</p>
        </div>
        <div className="steps">{steps.map(([label, title, text], i) => <article key={label}><div className="step-number">0{i + 1}<span>{label}</span></div><h3>{title}</h3><p>{text}</p></article>)}</div>
      </section>

      <section className="section why" id="why">
        <div className="why-statement">
          <div className="eyebrow">03 / WHO BELONGS HERE</div>
          <h2>You do not need<br /><em>all the answers.</em></h2>
          <a className="text-link" href="#apply">Tell us where you are starting <ArrowUpRight size={18} /></a>
        </div>
        <div className="principles">
          {[['Curiosity over credentials', 'Explain what you want to learn and show that you are ready to put it into practice.'], ['Participation with purpose', 'Make room for different perspectives, offer honest feedback, and share what you discover.'], ['Progress with integrity', 'Respect people’s time. Be honest about results, credit sources, and use AI thoughtfully.']].map(([a, b]) => <div key={a}><Check size={19} /><div><h3>{a}</h3><p>{b}</p></div></div>)}
        </div>
      </section>

      <section className="section faq" id="faq">
        <div><div className="eyebrow">04 / GOOD QUESTIONS</div><h2>Before<br /><em>you apply.</em></h2></div>
        <Accordion type="single" collapsible>{faqs.map(([q, a], i) => <AccordionItem value={String(i)} key={q}><AccordionTrigger>{q}</AccordionTrigger><AccordionContent>{a}</AccordionContent></AccordionItem>)}</Accordion>
      </section>

      <section className="contact section" id="apply">
        <div>
          <div className="eyebrow">YOUR STARTING POINT</div>
          <h2>Three questions.<br /><em>Two minutes.</em></h2>
          <p>That is all it takes to apply. Create your account, tell us how you want to join, and what you want to build.</p>
        </div>
        <ApplicationForm pathway={pathway} onPathwayChange={setPathway} applicant={applicant} />
      </section>
    </main>

    <footer>
      <a className="brand" href="/">agentix<span className="footer-squad">SQUAD</span></a>
      <span>© {new Date().getFullYear()} Agentix Squad.</span>
      <a href="/login">Member sign in <ArrowUpRight size={14} /></a>
      <a href="#main">Back to top ↑</a>
    </footer>
  </>;
}
