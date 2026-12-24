import fs from 'node:fs';
import path from 'node:path';
import HallEngine from './HallEngine';
import { Mark } from './Icons';
import { site } from '../lib/content';

/* Projects live in content/projects. See the README there. */
const all = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content/projects.json'), 'utf8'));
const works = all.filter((p) => p.hang), kinds = [...new Set(all.map((p) => p.kind))];
const BAY = [[3, 1], [4, 1], [4, 2], [3, 2], [2, 2], [1, 2], [1, 1]];

export default function Hall() {
  return (
    <div className="hl" id="hl" data-works={JSON.stringify(works.map(({ name, img, scene }) => ({ name, img, scene })))}>
      <canvas className="hl-c" id="hl-c" role="img" aria-label="A tall concrete hall. The words look up lie on the floor in sunlight, cut through an opening in the ceiling. Projects glow in the other openings overhead." />
      <a className="hl-m" href="#top" aria-label="Back to the start"><Mark /></a>

      <section className="hl-s" id="top"><div className="hl-t hl-t0">
        <h1>Amyaaz Aumeer, projects</h1><button type="button" className="hl-raise" hidden>Use my phone to look up</button>
      </div></section>
      <section className="hl-s"><div className="hl-t hl-t1">
        <p>Maps, apps and other useful things</p><small>Amyaaz Aumeer, Mauritius</small>
      </div></section>
      <section className="hl-s hl-short"><div className="hl-t" /></section>

      {works.map((w) => (
        <section className={'hl-s' + (w.scene ? ' hl-stage' : w.img[1] ? ' hl-two' : '')} key={w.slug}><div className="hl-t hl-w">
          {w.img.map((i) => <img key={i} src={'/assets/works/' + i + '.webp'} alt={w.name + ' on screen'} width="1600" height="1000" loading="lazy" />)}
          <h2>{w.name}</h2>
          <div><p>{w.text}{w.note ? <small> {w.note}</small> : null}</p>{w.link ? <a href={w.link.url} target="_blank" rel="noopener">{w.link.text}</a> : null}</div>
        </div></section>
      ))}

      <section className="hl-s hl-last"><div className="hl-t hl-w hl-e">
        <h2>Nothing here yet</h2>
        <div><a className="hl-mail" href={'mailto:' + site.email}>{site.email}</a>
          <nav aria-label="More"><a href={site.linkedin} target="_blank" rel="noopener">LinkedIn</a><a href={site.github} target="_blank" rel="noopener">GitHub</a><a href="/articles/">Writing</a></nav></div>
      </div></section>

      <div className="hl-h" aria-live="off"><p><b>0</b> stalls</p><p><i>0.0</i> m²</p><small><span className="m">Drag on the floor to add one</span><span className="t">Tap the floor to add one</span></small></div>
      <div className="hl-g" aria-hidden="true" />
      <button type="button" className="hl-n" aria-pressed="false">Sound off</button>
      <button type="button" className="hl-x">Index</button>
      <nav className="hl-p" aria-label="Plan of the ceiling">
        {BAY.map(([r, c], i) => <button key={i} type="button" data-i={i + 3} hidden={!works[i]} style={{ gridRow: r, gridColumn: c }}><span>{works[i]?.name}</span></button>)}
        <button type="button" data-i={works.length + 3} className="open" style={{ gridRow: 2, gridColumn: 1 }}><span>Contact</span></button>
      </nav>
      <dialog className="hl-d" aria-label="Index of projects">
        <form method="dialog"><button>Close</button></form>
        {kinds.map((k) => (
          <section key={k}><h2>{k}</h2><ul>
            {all.filter((p) => p.kind === k).map((p) => {
              const at = works.indexOf(p), row = <><b>{p.name}</b><i>{p.text}</i><span>{p.year}</span></>;
              return <li key={p.slug}>{at >= 0 ? <button type="button" data-i={at + 3}>{row}</button> : p.link ? <a href={p.link.url} target="_blank" rel="noopener">{row}</a> : <div>{row}</div>}</li>;
            })}
          </ul></section>
        ))}
      </dialog>
      <HallEngine />
    </div>
  );
}
