import fs from 'node:fs';
import path from 'node:path';
import PushEngine from './PushEngine';
import { Mark } from './Icons';
import { articles, site } from '../lib/content';

/* Projects live in content/projects. See the README there. */
const all = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content/projects.json'), 'utf8'));
const works = all.filter((p) => p.hang), kinds = [...new Set(all.map((p) => p.kind))];

const SERVICES = [
  ['Creator applications', 'One architecture for the whole business, with forms, reports, roles and logic that match how you really work.'],
  ['MRA e-invoicing', 'Invoices submit to the MRA inside the normal invoice flow, so nobody types anything twice.'],
  ['VAT returns', 'Returns generated in the MRA format, straight from your books.'],
  ['Workflow automation', 'Paper approvals turned into digital workflows that route themselves.'],
  ['Integrations', 'Zoho apps connected to each other and to the systems around them, with serverless functions where Zoho stops.'],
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
  ['Can you extend a setup we already have?', 'Yes. I start by reading what exists, then extend it rather than rebuilding what already works.'],
  ['Do you work outside Mauritius?', 'Yes. Projects are scoped, built and handed over online, mainly for teams in the Middle East and Africa.'],
  ['How does a project start?', 'Send a short note about the problem. I reply with questions and a proposed scope.'],
];

/* the order of the run: services after the third project, about just before the end */
const cut = Math.min(3, works.length);
const run = [{ say: 'start' }, ...works.slice(0, cut).map((w) => ({ work: w })), { say: 'services' }, ...works.slice(cut).map((w) => ({ work: w })), { say: 'about' }, { say: 'end' }];
const at = (f) => run.findIndex(f), stop = (w) => at((r) => r.work === w);
const data = run.map((r) => (r.work ? { img: r.work.img[0] } : r.say === 'services' ? { say: r.say, items: SERVICES.map(([t]) => t) } : { say: r.say }));
const Out = ({ href, children }) => <a href={href} target="_blank" rel="noopener">{children}</a>;

const Stop = ({ r }) => {
  if (r.say === 'start') return <section className="ps-t ps-t0" id="top"><h1>Amyaaz Aumeer, projects</h1><button type="button" className="ps-push">Give it a push</button></section>;
  if (r.say === 'services') return <section className="ps-t" id="services"><h2>Services</h2><p>Mostly Zoho Creator, connected to everything around it.</p><button type="button" className="ps-x" data-to="ix-services">What each one covers</button><ul className="ps-only">{SERVICES.map(([t, d]) => <li key={t}><b>{t}</b> {d}</li>)}</ul></section>;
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
    <section className="ps-t"><img src={'/assets/works/' + w.img[0] + '.webp'} alt={w.name + ' on screen'} width="1600" height="1000" loading="lazy" />
      <h2>{w.name}</h2><p>{w.text}{w.note ? <small> {w.note}</small> : null}</p>{w.link ? <Out href={w.link.url}>{w.link.text}</Out> : null}</section>);
};

export default function Push() {
  return (
    <div className="ps" id="ps" data-run={JSON.stringify(data)}>
      <canvas className="ps-c" id="ps-c" role="img" aria-label="A steel ball rolls through a long sunlit sculpture. Each thing it touches sets off the next: projects, services, and a portrait pushed out of the wall in pins." />
      <a className="ps-m" href="#top" aria-label="Back to the start"><Mark /></a>
      {run.map((r, i) => <Stop key={i} r={r} />)}
      <button type="button" className="ps-next ps-push">Next</button>
      <button type="button" className="ps-n" aria-pressed="false">Sound off</button>
      <button type="button" className="ps-x ps-ix">Index</button>
      <dialog className="ps-d" aria-label="Index">
        <form method="dialog"><button>Close</button></form>
        <nav aria-label="Jump to"><button type="button" data-i={at((r) => r.say === 'services')}>Services</button><button type="button" data-i={at((r) => r.say === 'about')}>About</button><button type="button" data-i={run.length - 1}>Contact</button></nav>
        {kinds.map((k) => (
          <section key={k}><h2>{k}</h2><ul>
            {all.filter((p) => p.kind === k).map((p) => {
              const row = <><b>{p.name}</b><i>{p.text}</i><span>{p.year}</span></>;
              return <li key={p.slug}>{works.includes(p) ? <button type="button" data-i={stop(p)}>{row}</button> : p.link ? <Out href={p.link.url}>{row}</Out> : <div>{row}</div>}</li>;
            })}
          </ul></section>
        ))}
        <section id="ix-services"><h2>Services</h2><ul>{SERVICES.map(([t, d]) => <li key={t}><div><b>{t}</b><i>{d}</i></div></li>)}</ul></section>
        <section><h2>How a project runs</h2><ul>{STEPS.map(([t, d]) => <li key={t}><div><b>{t}</b><i>{d}</i></div></li>)}</ul></section>
        <section><h2>Questions</h2><ul>{FAQ.map(([t, d]) => <li key={t}><div><b>{t}</b><i>{d}</i></div></li>)}</ul></section>
        <section><h2>Writing and press</h2><ul>
          {articles.slice(0, 5).map((a) => <li key={a.slug}><a href={`/articles/${a.slug}/`}><b>{a.title}</b><i>{a.date}</i></a></li>)}
          <li><Out href={site.pressUrl}><b lang="fr">Quand les logiciels se parlent enfin</b><i>Business Magazine, Mauritius</i></Out></li>
          <li><Out href={site.certUrl}><b>Certified Creator Developer, Associate</b><i>Zoho, January 2025</i></Out></li>
        </ul></section>
      </dialog>
      <PushEngine />
    </div>
  );
}
