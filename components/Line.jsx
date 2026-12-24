import { articles, site } from '../lib/content';
import { Mark } from './Icons';
import LineEngine from './LineEngine';

const SERVICES = [
  ['Custom Creator applications', 'One architecture for the whole business, with forms, reports, roles and logic that match how you really work.'],
  ['MRA e-invoicing', 'Invoices submit to the MRA inside the normal invoice flow, so nobody types anything twice.'],
  ['VAT returns', 'Returns generated in the MRA format, straight from your books.'],
  ['Workflow automation', 'Paper approvals turned into digital workflows that route themselves.'],
  ['Integrations and extensions', 'Zoho apps connected to each other and to the systems around them, with serverless functions where Zoho stops.'],
  ['Performance', 'Caching and serverless reads, so large datasets answer fast instead of hitting rate limits.'],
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

/* data-line tells the engine what the line becomes in each section */
export default function Line() {
  return (
    <div className="ln" id="ln">
      <canvas className="ln-c" id="ln-c" aria-hidden="true" />
      <a className="ln-mark" href="#top" aria-label="Back to the start"><Mark /></a>

      <section className="ln-s ln-hero" id="top" aria-label="Amyaaz Aumeer">
        <h1 className="ln-fig" data-line="name"><span>Amyaaz Aumeer</span></h1>
        <p>Digital solutions architect, Mauritius</p>
        <nav aria-label="Sections">{NAV.map(([id, l]) => (<a key={id} href={`#${id}`}>{l}</a>))}</nav>
      </section>

      <section className="ln-s ln-about" id="about" aria-label="About">
        <div className="ln-fig" data-line="face" role="img" aria-label="Portrait of Amyaaz Aumeer, drawn with one continuous line" />
        <div className="ln-t">
          <h2>I engineer what does not exist yet.</h2>
          <p>I work on both sides of a transformation project: understanding the business problem, and building the system that solves it.</p>
          <p>At MetaBox Technology, a certified Zoho partner in Mauritius, I work directly with businesses going through digital transformation. I am completing a BSc in Web and Multimedia Development at the University of Mauritius.</p>
          <p><a href={site.linkedin} target="_blank" rel="noopener">LinkedIn</a></p>
        </div>
      </section>

      <section className="ln-s" id="services" aria-label="Services">
        <h2>What I build</h2>
        <ul className="ln-rows" data-line="rows">
          {SERVICES.map(([t, d]) => (<li key={t}><h3>{t}</h3><p>{d}</p></li>))}
        </ul>
      </section>

      <section className="ln-s" id="process" aria-label="Process">
        <h2>Four steps, one person accountable</h2>
        <ol className="ln-loops" data-line="loops">
          {STEPS.map(([t, d]) => (<li key={t}><i aria-hidden="true" /><h3>{t}</h3><p>{d}</p></li>))}
        </ol>
      </section>

      <section className="ln-s ln-reach" id="reach" aria-label="Reach">
        <div className="ln-t">
          <h2>I work from here.</h2>
          <p>Projects are scoped, built and handed over online, mainly for teams in the Middle East and Africa. Mauritius shares its clock with Dubai and sits one hour ahead of Riyadh and Nairobi.</p>
          <p id="ln-now" />
        </div>
        <div className="ln-fig" data-line="isle" role="img" aria-label="The island of Mauritius, drawn with one continuous line"><span className="ln-pl">Port Louis</span></div>
      </section>

      <section className="ln-s" id="writing" aria-label="Writing">
        <h2>On paper</h2>
        <ul className="ln-rows" data-line="rows">
          <li><h3><a href={site.certUrl} target="_blank" rel="noopener">Certified Creator Developer, Associate</a></h3><p>Issued by Zoho, 21 January 2025. Credential ZCCA2474.</p></li>
          <li><h3 lang="fr"><a href={site.pressUrl} target="_blank" rel="noopener">MetaBox Technology&nbsp;: quand les logiciels se parlent enfin</a></h3><p>Business Magazine, Mauritius</p></li>
          {articles.slice(0, 5).map((a) => (<li key={a.slug}><h3><a href={`/articles/${a.slug}/`}>{a.title}</a></h3><p>{a.date}</p></li>))}
        </ul>
      </section>

      <section className="ln-s" id="questions" aria-label="Questions">
        <h2>Asked often</h2>
        <div className="ln-rows ln-faq" data-line="rows">
          {FAQ.map(([q, a], i) => (<details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>))}
        </div>
      </section>

      <section className="ln-s ln-end" id="contact" aria-label="Contact">
        <p>Tell me what you need built.</p>
        <a className="ln-mail" data-line="flat" href={`mailto:${site.email}`}>{site.email}</a>
        <p className="ln-lk"><a href={site.linkedin} target="_blank" rel="noopener">LinkedIn</a><a href={site.github} target="_blank" rel="noopener">GitHub</a><a href={site.youtube} target="_blank" rel="noopener">YouTube</a><a href="#top">Start again</a></p>
      </section>
      <LineEngine />
    </div>
  );
}
