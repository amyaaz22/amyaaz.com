import fs from 'node:fs';
import path from 'node:path';
import PushEngine from './PushEngine';
import { Mark } from './Icons';
import { articles, site } from '../lib/content';

/* Projects live in content/projects. See the README there. */
const all = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content/projects.json'), 'utf8'));
const kinds = [...new Set(all.map((p) => p.kind))];

const SERVICES = [
  ['Creator apps', 'Forms, roles and logic that match how you work.', 'One architecture for the whole business, with forms, reports, roles and logic that match how you really work.'],
  ['MRA e-invoicing', 'Submitted inside the normal invoice flow.', 'Invoices submit to the MRA inside the normal invoice flow, so nobody types anything twice.'],
  ['VAT returns', 'In the MRA format, straight from your books.', 'Returns generated in the MRA format, straight from your books.'],
  ['Automation', 'Paper approvals that route themselves.', 'Paper approvals turned into digital workflows that route themselves.'],
  ['Integrations', 'Your apps, talking to each other.', 'Zoho apps connected to each other and to the systems around them, with serverless functions where Zoho stops.'],
  ['Performance', 'Large datasets that answer fast.', 'Caching and serverless reads, so large datasets answer fast instead of hitting rate limits.'],
];
const STEPS = [
  ['Scope', 'We talk through the problem and what done looks like.'],
  ['Architect', 'I design the data, the roles and the automations before building.'],
  ['Build', 'You see working screens early and often, not at the end.'],
  ['Hand over', 'Documentation, training and support once it is live.'],
];
const FAQ = [
  ['Which Zoho products do you work with?', 'Zoho Creator is the core, with Deluge scripting, Zoho Flow automations and Catalyst serverless functions around it. I also connect Creator to Zoho Books and CRM.'],
  ['Can you extend a setup we already have?', 'Yes. I start by reading what exists, then extend it rather than rebuilding what already works.'],
  ['Do you work outside Mauritius?', 'Yes. Projects are scoped, built and handed over online, mainly for teams in the Middle East and Africa.'],
  ['How does a project start?', 'Send a short note about the problem. I reply with questions and a proposed scope.'],
];

const art = (k) => articles.find((a) => a.slug.startsWith(k)), INVOICE = art('mra-e-invoicing'), VAT = art('building-a-custom-zoho-books');
const PAGES = [['Multi-step approvals in Creator', 'Article'], ['Deluge or JavaScript', 'Article'], ['Faster calls with Catalyst Cache', 'Article'], ['A Books extension for VAT returns', 'Article'], ['E-invoicing with Zoho', 'Article'], ['Quand les logiciels se parlent enfin', 'Business Magazine, Mauritius']];

/* the order of the run. The day job leads, main projects are spread out, small ones share one wall. */
const works = all.filter((p) => p.hang), main = works.filter((p) => p.size === 'main'), small = works.filter((p) => p.size === 'small').slice(0, 6);
const W = (w) => ({ work: w }), run = [{ say: 'start' }, { say: 'invoice' }, ...main.slice(0, 1).map(W), { say: 'services' }, ...main.slice(1, 2).map(W), ...(small.length ? [{ say: 'small' }] : []), ...main.slice(2).map(W), { say: 'writing' }, { say: 'about' }, { say: 'end' }];
/* the invoice has three places to stop, so it has three captions */
const stops = run.flatMap((r) => (r.say === 'invoice' ? [0, 1, 2].map((n) => ({ ...r, n })) : [r])), at = (f) => stops.findIndex(f), stop = (w) => at((r) => r.work === w || (r.say === 'small' && small.includes(w)));
const data = run.map((r) => (r.work ? { img: r.work.img[0] } : r.say === 'services' ? { say: r.say, items: SERVICES.map(([t, d]) => [t, d]) } : r.say === 'small' ? { say: r.say, items: small.map((w) => ({ name: w.name, img: w.img[0] })) } : r.say === 'writing' ? { say: r.say, items: PAGES } : { say: r.say }));
const Out = ({ href, children }) => <a href={href} target="_blank" rel="noopener">{children}</a>;

const Stop = ({ r }) => {
  if (r.say === 'start') return <section className="ps-t ps-t0" id="top"><h1>Amyaaz Aumeer, projects</h1><button type="button" className="ps-push">Give it a push</button></section>;
  if (r.say === 'invoice') return r.n === 0 ? <section className="ps-t ps-side" id="work"><h2>What I do most days</h2><p>Tax rules in Mauritius now reach into invoicing itself. I make the software deal with it, so the people using it do not have to.</p></section>
    : r.n === 1 ? <section className="ps-t ps-side"><h2 className="ps-sr">The MRA signs it</h2><p>One small step on screen. Behind it, the invoice is sent, signed and filed.</p><a href={`/articles/${INVOICE.slug}/`}>How e-invoicing works</a></section>
      : <section className="ps-t ps-side"><h2 className="ps-sr">VAT fills itself in</h2><p>This used to mean merging exports and deleting rows by hand.</p><a href={`/articles/${VAT.slug}/`}>How the extension works</a></section>;
  if (r.say === 'small') return <section className="ps-t ps-list" id="small"><h2>Smaller things</h2><p>Tools, tests and a university project.</p><ul>{small.map((w) => <li key={w.slug}>{w.link ? <Out href={w.link.url}>{w.name}</Out> : w.name}</li>)}</ul></section>;
  if (r.say === 'writing') return <section className="ps-t ps-write" id="writing"><h2>Writing and press</h2><p>{articles.length} articles on building with Zoho, and a piece in Business Magazine.</p><nav aria-label="Writing"><a href="/articles/">Read the articles</a><Out href={site.pressUrl}>Business Magazine</Out></nav></section>;
  if (r.say === 'services') return <section className="ps-t ps-serv" id="services"><h2>Services</h2><p>Mostly Zoho Creator, connected to everything around it.</p><button type="button" className="ps-x" data-to="ix-services">What each one covers</button><ul className="ps-only">{SERVICES.map(([t, , d]) => <li key={t}><b>{t}</b> {d}</li>)}</ul></section>;
  if (r.say === 'about') return (
    <section className="ps-t ps-about" id="about"><h2>About</h2>
      <p>I work on both sides of a project: understanding the business problem, then building the system that solves it.</p>
      <p>By day at MetaBox Technology, a certified Zoho partner in Mauritius. Alongside it, finishing a BSc in Web and Multimedia Development at the University of Mauritius.</p>
      <nav aria-label="About links"><Out href={site.linkedin}>LinkedIn</Out><Out href={site.certUrl}>Certificate</Out><Out href={site.pressUrl}>Press</Out></nav>
    </section>);
  if (r.say === 'end') return (
    <section className="ps-t" id="contact"><h2>One thing sets off the next</h2><p>Amyaaz Aumeer, Mauritius</p><a href={'mailto:' + site.email}>{site.email}</a>
      <nav aria-label="More"><Out href={site.linkedin}>LinkedIn</Out><Out href={site.github}>GitHub</Out><a href="/articles/">Writing</a></nav></section>);
  const w = r.work;
  return (
    <section className={'ps-t' + (w === main[0] ? ' ps-first' : '')}><img src={'/assets/works/' + w.img[0] + '.webp'} alt={w.name + ' on screen'} width="1600" height="1000" loading="lazy" />
      <h2>{w.name}</h2><p>{w.text}{w.detail ? ' ' + w.detail : ''}{w.note ? <small> {w.note}</small> : null}</p>{w.link ? <Out href={w.link.url}>{w.link.text}</Out> : null}</section>);
};

export default function Push() {
  return (
    <div className="ps" id="ps" data-run={JSON.stringify(data)}>
      <canvas className="ps-c" id="ps-c" role="img" aria-label="A steel ball rolls through a long sunlit sculpture. Each thing it touches sets off the next: an invoice on its way to the tax office, services, projects, articles, and a portrait pushed out of the wall in pins." />
      <a className="ps-m" href="#top" aria-label="Back to the start"><Mark /></a>
      {stops.map((r, i) => <Stop key={i} r={r} />)}
      <button type="button" className="ps-next ps-push">Next</button>
      <button type="button" className="ps-n" aria-pressed="false">Sound off</button>
      <button type="button" className="ps-x ps-ix">Index</button>
      <dialog className="ps-d" aria-label="Index">
        <form method="dialog"><button>Close</button></form>
        <nav aria-label="Jump to"><button type="button" data-i={at((r) => r.say === 'invoice')}>Client work</button><button type="button" data-i={at((r) => r.say === 'services')}>Services</button><button type="button" data-i={at((r) => r.say === 'about')}>About</button><button type="button" data-i={stops.length - 1}>Contact</button></nav>
        <section id="ix-services"><h2>Services</h2><ul>{SERVICES.map(([t, , d]) => <li key={t}><div><b>{t}</b><i>{d}</i></div></li>)}</ul></section>
        <section><h2>How a project runs</h2><ul>{STEPS.map(([t, d]) => <li key={t}><div><b>{t}</b><i>{d}</i></div></li>)}</ul></section>
        {kinds.map((k) => (
          <section key={k}><h2>{k}</h2><ul>
            {all.filter((p) => p.kind === k).map((p) => {
              const row = <><b>{p.name}</b><i>{p.text}</i><span>{p.year}</span></>;
              return <li key={p.slug}>{works.includes(p) ? <button type="button" data-i={stop(p)}>{row}</button> : p.link ? <Out href={p.link.url}>{row}</Out> : <div>{row}</div>}</li>;
            })}
          </ul></section>
        ))}
        <section><h2>Questions</h2><ul>{FAQ.map(([t, d]) => <li key={t}><div><b>{t}</b><i>{d}</i></div></li>)}</ul></section>
        <section><h2>Writing and press</h2><ul>
          {articles.map((a) => <li key={a.slug}><a href={`/articles/${a.slug}/`}><b>{a.title}</b><i>{a.date}</i></a></li>)}
          <li><Out href={site.pressUrl}><b lang="fr">Quand les logiciels se parlent enfin</b><i>Business Magazine, Mauritius</i></Out></li>
          <li><Out href={site.certUrl}><b>Certified Creator Developer, Associate</b><i>Zoho, January 2025</i></Out></li>
        </ul></section>
      </dialog>
      <PushEngine />
    </div>
  );
}
