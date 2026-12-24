import fs from 'node:fs';
import path from 'node:path';
import PushEngine from './PushEngine';
import { Mark } from './Icons';
import { site } from '../lib/content';

/* Projects live in content/projects. See the README there. */
const all = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content/projects.json'), 'utf8'));
const works = all.filter((p) => p.hang), kinds = [...new Set(all.map((p) => p.kind))];

export default function Push() {
  return (
    <div className="ps" id="ps" data-works={JSON.stringify(works.map(({ name, img }) => ({ name, img })))}>
      <canvas className="ps-c" id="ps-c" role="img" aria-label="A steel ball rolls through a long sunlit sculpture. Each thing it touches sets off the next, and each one turns out to be a project." />
      <a className="ps-m" href="#top" aria-label="Back to the start"><Mark /></a>
      <section className="ps-t ps-t0" id="top"><h1>Amyaaz Aumeer, projects</h1><button type="button" className="ps-push">Give it a push</button></section>
      {works.map((w) => (
        <section className="ps-t" key={w.slug}>
          <img src={'/assets/works/' + w.img[0] + '.webp'} alt={w.name + ' on screen'} width="1600" height="1000" loading="lazy" />
          <h2>{w.name}</h2><p>{w.text}{w.note ? <small> {w.note}</small> : null}</p>{w.link ? <a href={w.link.url} target="_blank" rel="noopener">{w.link.text}</a> : null}
        </section>
      ))}
      <section className="ps-t">
        <h2>One thing sets off the next</h2><p>Amyaaz Aumeer, Mauritius</p><a href={'mailto:' + site.email}>{site.email}</a>
        <nav aria-label="More"><a href={site.linkedin} target="_blank" rel="noopener">LinkedIn</a><a href={site.github} target="_blank" rel="noopener">GitHub</a><a href="/articles/">Writing</a></nav>
      </section>
      <button type="button" className="ps-next ps-push">Next</button>
      <button type="button" className="ps-n" aria-pressed="false">Sound off</button>
      <button type="button" className="ps-x">Index</button>
      <dialog className="ps-d" aria-label="Index of projects">
        <form method="dialog"><button>Close</button></form>
        {kinds.map((k) => (
          <section key={k}><h2>{k}</h2><ul>
            {all.filter((p) => p.kind === k).map((p) => {
              const at = works.indexOf(p), row = <><b>{p.name}</b><i>{p.text}</i><span>{p.year}</span></>;
              return <li key={p.slug}>{at >= 0 ? <button type="button" data-i={at + 1}>{row}</button> : p.link ? <a href={p.link.url} target="_blank" rel="noopener">{row}</a> : <div>{row}</div>}</li>;
            })}
          </ul></section>
        ))}
      </dialog>
      <PushEngine />
    </div>
  );
}
