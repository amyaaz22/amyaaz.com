import { articles, site } from '../lib/content';
import { Mark } from './Icons';
import CalibreEngine from './CalibreEngine';

/* six moving parts in the movement, six services */
const SERVICES = [
  ['barrel', 'Mainspring barrel', 'Custom Creator applications', 'One architecture for the whole business, with forms, reports, roles and logic that match how you really work.'],
  ['center', 'Centre wheel', 'MRA e-invoicing', 'Invoices submit to the MRA inside the normal invoice flow, so nobody types anything twice.'],
  ['third', 'Third wheel', 'VAT returns', 'Returns generated in the MRA format, straight from your books.'],
  ['fourth', 'Fourth wheel', 'Workflow automation', 'Paper approvals turned into digital workflows that route themselves.'],
  ['esc', 'Escape wheel', 'Integrations and extensions', 'Zoho apps connected to each other and to the systems around them, with serverless functions where Zoho stops.'],
  ['bal', 'Balance', 'Performance', 'Caching and serverless reads, so large datasets answer fast instead of hitting rate limits.'],
];
const STEPS = [
  ['Scope', 'We talk through the problem and what done looks like.'],
  ['Architect', 'I design the data, the roles and the automations before building.'],
  ['Build', 'You see working screens early and often, not at the end.'],
  ['Hand over', 'Documentation, training and support once it is live.'],
];
const FAQ = [
  ['Which Zoho products do you work with?', 'Zoho Creator is the core, with Deluge scripting, Zoho Flow automations and Catalyst serverless functions around it. I also connect Creator to Zoho Books and CRM.'],
  ['Can you extend a Zoho setup we already have?', 'Yes. I start by reading what exists, then extend it rather than rebuilding what already works.'],
  ['Do you work outside Mauritius?', 'Yes. Projects are scoped, built and handed over online, mainly for teams in the Middle East and Africa.'],
  ['Can you handle MRA e-invoicing?', 'Yes. I build it into the invoice flow, so invoices submit as part of normal work.'],
  ['How does a project start?', 'Send a short note about the problem. I reply with questions and a proposed scope.'],
];
const CITIES = [['Port Louis', 'Indian/Mauritius'], ['Dubai', 'Asia/Dubai'], ['Riyadh', 'Asia/Riyadh'], ['Nairobi', 'Africa/Nairobi'], ['Cairo', 'Africa/Cairo'], ['Johannesburg', 'Africa/Johannesburg'], ['Lagos', 'Africa/Lagos'], ['Casablanca', 'Africa/Casablanca']];

const NAV = [['about', 'About'], ['services', 'Services'], ['process', 'Process'], ['reach', 'Reach'], ['writing', 'Writing'], ['questions', 'Questions'], ['contact', 'Contact']];

export default function Calibre() {
  return (
    <div className="cb" id="cb">
      <canvas className="cb-gl" id="cb-gl" aria-hidden="true" />
      <svg className="cb-parts" id="cb-parts" aria-hidden="true">
        {SERVICES.map(([k, part]) => (<g key={k} data-k={k}><line /><circle className="r" r="19" /><circle r="4" /><text>{part}</text></g>))}
      </svg>
      <svg className="cb-dial" id="cb-dial" viewBox="-100 -100 200 200" aria-hidden="true">
        <defs><filter id="cb-sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="1.6" dy="2.4" stdDeviation="1.5" floodColor="#000" floodOpacity=".75" /></filter><linearGradient id="cb-h" x1="0" x2="1"><stop offset="0" stopColor="#a98f69" /><stop offset=".49" stopColor="#d9c19a" /><stop offset=".51" stopColor="#fff3da" /><stop offset="1" stopColor="#cdb288" /></linearGradient></defs>
        <text className="cy" y="37" id="cb-city">Port Louis</text><text className="cz" y="47" id="cb-off">Home time</text>
        <g filter="url(#cb-sh)" id="cb-hh"><path fill="url(#cb-h)" d="M-2.6 12 L-2.9 -46 L0 -54 L2.9 -46 L2.6 12Z" /></g>
        <g filter="url(#cb-sh)" id="cb-hm"><path fill="url(#cb-h)" d="M-1.9 16 L-2 -76 L0 -83 L2 -76 L1.9 16Z" /></g>
        <g filter="url(#cb-sh)" id="cb-hs"><path fill="#c8263a" d="M-.55 24 L-.55 -86 L.55 -86 L.55 24Z" /><circle r="3.4" fill="#c8263a" /><circle r="1.2" fill="#0a0908" /></g>
      </svg>

      <a className="cb-mark" href="#top" aria-label="Back to the start"><Mark /></a>
      <button type="button" className="cb-snd" id="cb-snd" aria-pressed="false">Hear it run</button>

      <section className="cb-hero" id="top" aria-label="Amyaaz Aumeer">
        <h1>Amyaaz<br />Aumeer</h1>
        <p>Digital solutions architect in Mauritius. I build business systems the way this is built: every part moves the next.</p>
      </section>

      <section className="cb-s" id="about" aria-label="About"><div className="cb-in">
        <h2>I engineer what does not exist yet.</h2>
        <div className="cb-about">
          <img src="/assets/img/amyaaz-aumeer-portrait.webp" width="800" height="1000" alt="Amyaaz Aumeer" loading="lazy" decoding="async" />
          <div>
            <p className="ld">I work on both sides of a transformation project: understanding the business problem, and building the system that solves it.</p>
            <p>At MetaBox Technology, a certified Zoho partner in Mauritius, I work directly with businesses going through digital transformation. I am completing a BSc in Web and Multimedia Development at the University of Mauritius.</p>
            <a className="cb-a" href={site.linkedin} target="_blank" rel="noopener">Connect on LinkedIn</a>
          </div>
        </div>
      </div></section>

      <section className="cb-s cb-pin cb-ex" id="services" aria-label="Services"><div className="cb-stick"><div className="cb-in">
        <h2>Six moving parts. Six services.</h2>
        <ul className="cb-svc" id="cb-svc">
          {SERVICES.map(([k, , t, d], i) => (<li key={k} data-k={k} className={i === 0 ? 'on' : ''}><button type="button">{t}</button><p>{d}</p></li>))}
        </ul>
      </div></div></section>

      <section className="cb-s cb-pin cb-r" id="process" aria-label="Process"><div className="cb-stick"><div className="cb-in">
        <h2>Four steps, one person accountable.</h2>
        <ol className="cb-steps" id="cb-steps">
          {STEPS.map(([t, d], i) => (<li key={t} className={i === 0 ? 'on' : ''}><h3>{t}</h3><p>{d}</p></li>))}
        </ol>
      </div></div></section>

      <section className="cb-s" id="reach" aria-label="Reach"><div className="cb-in">
        <h2>Mauritius time is Dubai time.</h2>
        <p className="ld">I am based in Mauritius and work across the Middle East and Africa, one hour ahead of Riyadh and Nairobi. Pick a city and the dial will set itself.</p>
        <ul className="cb-cities" id="cb-cities">
          {CITIES.map(([c, z], i) => (<li key={c}><button type="button" data-tz={z} aria-pressed={i === 0}><span>{c}</span><time /></button></li>))}
        </ul>
      </div></section>

      <section className="cb-s" id="writing" aria-label="Writing"><div className="cb-in">
        <h2>Certified by Zoho. Featured in the press.</h2>
        <div className="cb-two">
          <div><h3>Certified Creator Developer, Associate</h3><p>Issued by Zoho on 21 January 2025. Credential ZCCA2474.</p><a className="cb-a" href={site.certUrl} target="_blank" rel="noopener">Verify the credential</a></div>
          <div><h3 lang="fr">MetaBox Technology&nbsp;: quand les logiciels se parlent enfin</h3><p>Business Magazine, Mauritius</p><a className="cb-a" href={site.pressUrl} target="_blank" rel="noopener">Read the feature</a></div>
        </div>
        <ul className="cb-arts">
          {articles.slice(0, 5).map((a) => (<li key={a.slug}><a href={`/articles/${a.slug}/`}><span>{a.title}</span><small>{a.date}</small></a></li>))}
        </ul>
        <a className="cb-a" href="/articles/">All articles</a>
      </div></section>

      <section className="cb-s cb-r" id="questions" aria-label="Questions"><div className="cb-in">
        <h2>Things people ask first.</h2>
        <div className="cb-faq">
          {FAQ.map(([q, a], i) => (<details key={q} name="faq" open={i === 0}><summary>{q}</summary><p>{a}</p></details>))}
        </div>
      </div></section>

      <section className="cb-s" id="contact" aria-label="Contact"><div className="cb-in">
        <h2>Tell me what you need built.</h2>
        <form className="cb-form" id="cb-form" data-to={site.email} noValidate>
          <label>Your name<input name="name" type="text" autoComplete="name" maxLength={120} required /></label>
          <label>What do you need built?<textarea name="message" rows={3} maxLength={1500} required /></label>
          <button type="submit">Write the email</button>
          <p className="st" role="status" aria-live="polite" />
        </form>
        <p className="cb-lks"><a href={`mailto:${site.email}`}>{site.email}</a><a href={site.linkedin} target="_blank" rel="noopener">LinkedIn</a><a href={site.github} target="_blank" rel="noopener">GitHub</a><a href={site.youtube} target="_blank" rel="noopener">YouTube</a></p>
      </div></section>

      <nav className="cb-nav" id="cb-nav" aria-label="Sections">{NAV.map(([id, l]) => (<a key={id} href={`#${id}`}>{l}</a>))}</nav>
      <CalibreEngine />
    </div>
  );
}
