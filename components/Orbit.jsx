import fs from 'node:fs';
import path from 'node:path';
import OrbitEngine from './OrbitEngine';
import { Mark } from './Icons';
import { articles, site } from '../lib/content';

/* Projects live in content/projects. See the README there. Nothing here ranks them: same star, same panel, same size. */
const works = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content/projects.json'), 'utf8')).filter((p) => p.hang);
const groups = [...new Set(works.map((p) => p.who))].map((who) => ({ who, list: works.map((p, i) => ({ p, i })).filter(({ p }) => p.who === who) }));
const SERVICES = [
  ['Creator applications', 'One architecture for the whole business, with forms, reports, roles and logic that match how you really work.', 'Zoho Creator, Deluge'],
  ['MRA e-invoicing', 'Invoicing that submits to the MRA inside the normal invoice flow, so nobody types anything twice.', 'Zoho Books, Deluge'],
  ['VAT returns', 'Returns generated in the MRA format, straight from your books.', 'Zoho Books'],
  ['Workflow automation', 'Paper approvals turned into digital workflows that route themselves.', 'Zoho Flow, Deluge'],
  ['Integrations', 'Apps connected to each other and to the systems around them, with serverless functions where Zoho stops.', 'Catalyst, APIs'],
  ['Performance', 'Caching and serverless reads, so large datasets answer fast instead of hitting rate limits.', 'Catalyst'],
];
const STEPS = [['Scope', 'We talk through the problem and what done looks like.'], ['Architect', 'I design the data, the roles and the automations before building.'], ['Build', 'You see working screens early and often, not at the end.'], ['Hand over', 'Documentation, training and support once it is live.']];
const FAQ = [
  ['Which Zoho products do you work with?', 'Zoho Creator is the core, with Deluge scripting, Zoho Flow automations and Catalyst serverless functions around it. I also connect Creator to Zoho Books and CRM.'],
  ['Can you extend a setup we already have?', 'Yes. I start by reading what exists, then extend it rather than rebuilding what already works.'],
  ['Do you work outside Mauritius?', 'Yes. Projects are scoped, built and handed over online, mainly for teams in the Middle East and Africa. Mauritius shares its time zone with the UAE.'],
  ['How does a project start?', 'Send a short note about the problem. I reply with questions and a proposed scope.'],
];
const Out = ({ href, children, ...p }) => <a href={href.replace('https://amyaaz.com/', '/')} {...(href.startsWith('https://amyaaz.com/') ? {} : { target: '_blank', rel: 'noopener' })} {...p}>{children}</a>;

export default function Orbit() {
  return (
    <div className="ob" id="ob">
      <canvas className="ob-c" id="ob-c" role="img" aria-label="A flight from a small solar system down to the island of Mauritius, through a day, into a night full of stars, and out again at dawn." />
      <div className="ob-chip gl" aria-hidden="true" />
      <a className="ob-m gl" href="#top" data-go="top" aria-label="Back to the start"><Mark /></a>
      <details className="ob-menu gl"><summary>Menu</summary><nav aria-label="Sections"><a href="#services" data-go="services">What I do</a><a href="#work" data-go="work">Work</a><a href="#about" data-go="about">About</a><a href="#writing" data-go="writing">Writing</a><a href="#contact" data-go="contact">Contact</a></nav></details>

      <section data-s="top" id="top" className="ob-hero"><div className="ob-in"><h1>Amyaaz Aumeer</h1><p>Solution architect, Mauritius</p></div><p className="ob-hint"><span className="fine">Move the stars. Drag to look around. </span>Scroll to travel.</p></section>
      <section data-s="far" className="ob-line ob-r"><p>From far enough away, every business looks simple.</p></section>
      <section data-s="near" className="ob-line"><p>Closer in, it is people, paper and a hundred small steps.</p></section>
      <section data-s="island" className="ob-line"><div><p>I build the systems that carry them.</p><p className="ob-s">I work at MetaBox Technology, a certified Zoho partner, on both sides of the job: understanding the problem, then building what solves it. This is where I do it from.</p></div></section>

      <section data-s="services" id="services" className="ob-serv"><div className="ob-pin"><h2>What I do</h2><div className="ob-rail"><ul className="ob-row">{SERVICES.map(([t, d, w]) => <li key={t} className="gl"><h3>{t}</h3><p>{d}</p><small>{w}</small></li>)}</ul></div></div></section>
      <section data-s="steps" className="ob-steps"><div className="gl"><h2>The same person, start to finish</h2><ol>{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol></div></section>

      <section data-s="work" id="work" className="ob-work"><div className="ob-pin"><header><h2>Now look up</h2><p>Every light is something I built, grouped by who it is for. <span className="fine">Pull them around, or open one.</span></p></header>
        <div className="ob-sky"><canvas aria-hidden="true" />{groups.map(({ who, list }) => <div className="ob-g" key={who}><h3>For {who === 'Businesses' ? 'businesses' : who === 'Football' ? 'football' : who === 'Everyone else' ? 'everyone else' : who}</h3>{list.map(({ p, i }) => <button type="button" key={p.slug} data-p={i}><i aria-hidden="true" /><span>{p.name}</span></button>)}</div>)}</div>
      </div></section>
      <dialog className="ob-d gl" aria-label="Project">
        <form method="dialog"><button>Close</button></form>
        {works.map((p, i) => (
          <article key={p.slug} hidden={i > 0} data-n={p.name}>
            {p.img[0] ? <img src={`/assets/works/${p.img[0]}.webp`} alt={`${p.name} on screen`} width="1600" height="1000" loading="lazy" /> : <ol className="ob-flow">{p.steps.map((s) => <li key={s}>{s}</li>)}</ol>}
            <h2>{p.name}</h2><p>{p.text}</p>{p.detail ? <p>{p.detail}</p> : null}
            <p className="ob-k">{[p.kind, p.year].filter(Boolean).join(', ')}{p.note ? `. ${p.note}` : ''}</p>{p.link ? <Out href={p.link.url} className="ob-a">{p.link.text}</Out> : null}
          </article>))}
        <p className="ob-dx">Next: <button type="button" className="ob-dn" /></p>
      </dialog>

      <section data-s="about" id="about" className="ob-about"><div className="ob-pin"><div className="gl"><h2>About</h2>
        <p>I am a digital solutions architect in Mauritius, specialised in Zoho. My depth is in Deluge logic, Creator workflows, Flow automations and Catalyst functions. I build what does not exist yet, not only configure what does.</p>
        <p>By day I work at MetaBox Technology, directly with businesses changing how they run. Alongside it I am finishing a BSc in Web and Multimedia Development at the University of Mauritius.</p>
        <nav aria-label="Profiles"><Out href={site.linkedin}>LinkedIn</Out><Out href={site.certUrl}>Zoho certificate</Out><Out href={site.github}>GitHub</Out></nav></div></div></section>

      <section data-s="writing" id="writing" className="ob-write"><div className="gl"><h2>Writing and press</h2><ul>
        <li><Out href={site.pressUrl}><b lang="fr">Quand les logiciels se parlent enfin</b><span>Business Magazine</span></Out></li>
        {articles.map((a) => <li key={a.slug}><a href={`/articles/${a.slug}/`}><b>{a.title}</b><span>{a.date}</span></a></li>)}</ul></div></section>

      <section data-s="contact" id="contact" className="ob-end"><div><h2>Tell me what you need built</h2><p><a className="ob-mail" href={'mailto:' + site.email}>{site.email}</a></p>
        <nav aria-label="Elsewhere"><Out href={site.linkedin}>LinkedIn</Out><Out href={site.github}>GitHub</Out><Out href={site.youtube}>YouTube</Out></nav></div>
        <div className="ob-faq">{FAQ.map(([q, a]) => <details key={q} className="gl" name="faq"><summary>{q}</summary><p>{a}</p></details>)}</div>
        <details className="ob-cr"><summary>Map credits</summary><p>Relief: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under Copernicus by the European Union and ESA. Land cover: © ESA WorldCover project 2021, modified Copernicus Sentinel data processed by the ESA WorldCover consortium, CC BY 4.0. Lagoon: modified Copernicus Sentinel data 2020-2023. Coast and roads: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL. Island data prepared by the open source Mauritius Life project, MIT. Planets, Earth, clouds, city lights and Milky Way: <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Solar System Scope</a>, CC BY 4.0, adapted, based on NASA data. Colours are graded, fields and trees are filled in from the land cover, heights are exaggerated, and the solar system is not to scale.</p></details></section>
      <OrbitEngine />
    </div>
  );
}
