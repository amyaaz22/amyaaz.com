import { articles, site } from '../lib/content';
import { SECTIONS } from '../lib/vitrine/data';
import { Mark } from './Icons';
import VitrineEngine from './VitrineEngine';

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

/* words are wrapped so each can clear like vapour; screen readers get the plain sentence */
function Head({ children }) {
  return (
    <h2 className="vt-h" aria-label={children}>
      {children.split(' ').map((w, i) => (<span key={i} aria-hidden="true" style={{ '--w': i }}>{w} </span>))}
    </h2>
  );
}

function Sec({ i, side, children, className = '' }) {
  const s = SECTIONS[i];
  return (
    <section className={`vt-s vt-${side} ${className}`} id={s.id} data-i={i} aria-label={s.label} style={{ '--a': s.hex }}>
      <div className="vt-in">{children}</div>
    </section>
  );
}

export default function Vitrine() {
  return (
    <div className="vt" id="vt">
      <canvas className="vt-gl" id="vt-gl" aria-hidden="true" />
      <a className="vt-mark" href="#top" aria-label="Back to the start"><Mark /></a>

      <section className="vt-hero" id="top" aria-label="Amyaaz Aumeer">
        <h1 className="vt-name"><span>Amyaaz</span> <span>Aumeer</span></h1>
        <p className="vt-lede">Digital solutions architect in Mauritius. I design and build the systems businesses run on.</p>
        <p className="vt-cue">Choose a bottle, or scroll</p>
      </section>

      <Sec i={0} side="l">
        <Head>I engineer what does not exist yet.</Head>
        <div className="vt-about">
          <img src="/assets/img/amyaaz-aumeer-portrait.webp" width="800" height="1000" alt="Amyaaz Aumeer" loading="lazy" decoding="async" />
          <div>
            <p className="vt-ld">I work on both sides of a transformation project: understanding the business problem, and building the system that solves it.</p>
            <p>At MetaBox Technology, a certified Zoho partner in Mauritius, I work directly with businesses going through digital transformation. I am completing a BSc in Web and Multimedia Development at the University of Mauritius.</p>
            <p><a className="vt-a" href={site.linkedin} target="_blank" rel="noopener">Connect on LinkedIn</a></p>
          </div>
        </div>
      </Sec>

      <Sec i={1} side="r">
        <Head>Six ways I make systems talk.</Head>
        <ul className="vt-svc">
          {SERVICES.map(([t, d]) => (<li key={t}><h3>{t}</h3><p>{d}</p></li>))}
        </ul>
      </Sec>

      <section className="vt-s vt-pin" id="process" data-i={2} aria-label="Process" style={{ '--a': SECTIONS[2].hex }}>
        <div className="vt-stick">
          <div className="vt-pl"><Head>Four steps, one person accountable.</Head></div>
          <ol className="vt-steps">
            {STEPS.map(([t, d], i) => (<li key={t} className={i === 0 ? 'on' : ''}><h3>{t}</h3><p>{d}</p></li>))}
          </ol>
        </div>
      </section>

      <Sec i={3} side="l">
        <Head>Based in Mauritius. Working across the Middle East and Africa.</Head>
        <p className="vt-ld">Mauritius shares its clock with Dubai and sits one hour ahead of Riyadh and Nairobi, so we work the same day.</p>
        <ul className="vt-clock" id="vt-clock">
          {CITIES.map(([c, z]) => (<li key={c} data-tz={z}><span>{c}</span><time /></li>))}
        </ul>
      </Sec>

      <Sec i={4} side="r">
        <Head>Certified by Zoho. Featured in the press.</Head>
        <div className="vt-two">
          <div className="vt-cert">
            <h3>Certified Creator Developer, Associate</h3>
            <p>Issued by Zoho on 21 January 2025. Credential ZCCA2474.</p>
            <a className="vt-a" href={site.certUrl} target="_blank" rel="noopener">Verify the credential</a>
          </div>
          <div className="vt-press">
            <blockquote lang="fr">MetaBox Technology&nbsp;: quand les logiciels se parlent enfin.</blockquote>
            <p>Business Magazine, Mauritius</p>
            <a className="vt-a" href={site.pressUrl} target="_blank" rel="noopener">Read the feature</a>
          </div>
        </div>
        <ul className="vt-arts">
          {articles.slice(0, 5).map((a) => (<li key={a.slug}><a href={`/articles/${a.slug}/`}><span>{a.title}</span><small>{a.date}</small></a></li>))}
        </ul>
        <a className="vt-a" href="/articles/">All articles</a>
      </Sec>

      <Sec i={5} side="l">
        <Head>Things people ask first.</Head>
        <div className="vt-faq">
          {FAQ.map(([q, a], i) => (<details key={q} name="faq" open={i === 0}><summary>{q}</summary><p>{a}</p></details>))}
        </div>
      </Sec>

      <Sec i={6} side="r">
        <Head>Tell me what you need built.</Head>
        <p className="vt-ld">A custom Creator app, a Deluge automation, an MRA e-invoicing integration or a full Zoho implementation.</p>
        <form className="vt-form" id="vt-form" data-to={site.email} noValidate>
          <label>Your name<input name="name" type="text" autoComplete="name" maxLength={120} required /></label>
          <label>What do you need built?<textarea name="message" rows={4} maxLength={1500} required /></label>
          <button type="submit">Write the email</button>
          <p className="vt-st" role="status" aria-live="polite" />
        </form>
      </Sec>

      <section className="vt-end" id="end" aria-label="Contact details">
        <a className="vt-mail" href={`mailto:${site.email}`}>{site.email}</a>
        <p className="vt-lks"><a href={site.linkedin} target="_blank" rel="noopener">LinkedIn</a><a href={site.github} target="_blank" rel="noopener">GitHub</a><a href={site.youtube} target="_blank" rel="noopener">YouTube</a></p>
      </section>

      <div className="vt-pick" id="vt-pick">
        {SECTIONS.map((s, i) => (<button type="button" key={s.id} data-i={i} style={{ '--a': s.hex }}><span>{s.label}</span></button>))}
      </div>
      <nav className="vt-nav" id="vt-nav" aria-label="Sections">
        {SECTIONS.map((s, i) => (<a key={s.id} href={`#${s.id}`} data-i={i} style={{ '--a': s.hex }}><span>{s.label}</span></a>))}
      </nav>

      <div className="vt-intro" id="vt-intro" aria-hidden="true">
        <svg viewBox="0 0 1000 1000">
          <defs>
            <filter id="pi-goo" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b" />
              <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" />
            </filter>
            <clipPath id="pi-clip"><circle id="pi-clipc" cx="500" cy="520" r="0" /></clipPath>
          </defs>
          <g filter="url(#pi-goo)" fill="#ea5a30">
            <ellipse id="pi-drop" cx="500" cy="-80" rx="16" ry="30" />
            <circle id="pi-blob" cx="500" cy="520" r="0" />
            <g id="pi-bits" />
          </g>
          <circle id="pi-ring" cx="500" cy="520" r="0" fill="none" stroke="#ea5a30" strokeWidth="2" opacity="0" />
          <g clipPath="url(#pi-clip)"><g id="pi-A" transform="translate(500 520) scale(3) translate(-100 -97)"><path fill="#ea5a30" fillRule="evenodd" d="M 77.476 71.750 C 65.521 95.263, 49.910 125.862, 42.786 139.750 L 29.833 165 44.908 165 L 59.983 165 65.500 154 C 68.534 147.950, 71.476 143, 72.038 143 C 73.792 143, 114.484 136.841, 114.802 136.528 C 115.214 136.121, 104.636 130.294, 92.257 124.107 L 82.013 118.988 90.743 101.494 C 95.545 91.872, 99.746 84, 100.078 84 C 100.411 84, 103.639 90.188, 107.252 97.750 C 110.865 105.313, 119.774 123.537, 127.051 138.250 L 140.281 165 155.222 165 L 170.164 165 155.709 136.750 C 147.759 121.213, 132.160 90.613, 121.044 68.750 C 109.928 46.887, 100.468 29, 100.023 29 C 99.577 29, 89.431 48.237, 77.476 71.750" /></g></g>
        </svg>
      </div>
      <VitrineEngine />
    </div>
  );
}
