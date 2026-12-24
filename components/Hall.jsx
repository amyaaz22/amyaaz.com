import HallEngine from './HallEngine';
import { Mark } from './Icons';
import { site } from '../lib/content';

/* r and c place each work on the ceiling as you see it lying back: the far end of the hall is at the bottom. */
const works = [
  { r: 3, c: 1, name: 'Stall Layout Plotter', img: ['plan'], stage: true, text: 'Plans a food fair at true scale. This hall is its default size, 30.8 by 20.5 metres, so the plan fits the floor below you. Keep scrolling.', note: 'Sample layout.', href: 'https://github.com/amyaaz22/fair-stall-layout-plotter', link: 'See the code' },
  { r: 4, c: 1, name: 'Rabita Pitch Walkthrough', img: ['rabita'], text: 'A courtyard rebuilt in 3D for a football tournament. Walk through it, look down on it, and switch between the two pitch sizes.', href: 'https://rabita-pitch-walkthrough.vercel.app', link: 'Walk the pitch' },
  { r: 4, c: 2, name: 'Pitchside', img: ['pitch2', 'pitch'], text: 'Runs a football tournament from the live draw to the final: fixtures, scoring, and a display for the big screen.', note: 'Shown with sample teams.', href: 'https://pitchside-amz-22.vercel.app', link: 'Open Pitchside' },
  { r: 3, c: 2, name: 'TerainPlan', img: ['terain2'], text: 'Give it a plot of land, one of four Mauritian house styles and a budget, and it stands the house up in 3D.', href: 'https://github.com/amyaaz22/terain-plan---house-generator', link: 'See the code' },
  { r: 2, c: 2, name: 'OPFC Connect', img: ['opfc'], text: 'Runs a football academy in Pailles: players, training sessions, QR attendance and fees, with a view each for coaches, parents and players.', note: 'Shown with sample data.' },
  { r: 1, c: 2, name: 'Atelier Tailleur', img: ['atelier'], text: 'A tailoring studio online: fittings booked by measurement, a shop, and an admin side. A university project built with a teammate, in PHP and MySQL.' },
  { r: 1, c: 1, name: 'Dodo\u2019s Compass', img: ['dodo'], text: 'A site for exploring Mauritius, above the water and below it.', href: 'https://github.com/amyaaz22/dodos-compass', link: 'See the code' },
];

export default function Hall() {
  return (
    <div className="hl" id="hl">
      <canvas className="hl-c" id="hl-c" role="img" aria-label="A tall concrete hall. The name Amyaaz Aumeer lies on the floor in sunlight, cut through an opening in the ceiling. Seven projects glow in the other openings overhead." />
      <a className="hl-m" href="#top" aria-label="Back to the start"><Mark /></a>

      <section className="hl-s" id="top"><div className="hl-t hl-t0">
        <h1>Amyaaz Aumeer</h1><p>Look up.</p><button type="button" className="hl-raise" hidden>Use my phone to look up</button>
      </div></section>
      <section className="hl-s"><div className="hl-t hl-t1">
        <p>Zoho developer at MetaBox Technology in Mauritius. He builds the systems a business runs on, and after hours, things like these.</p>
      </div></section>
      <section className="hl-s hl-short"><div className="hl-t" /></section>

      {works.map((w) => (
        <section className={'hl-s' + (w.stage ? ' hl-stage' : w.img[1] ? ' hl-two' : '')} key={w.name}><div className="hl-t hl-w">
          {w.img.map((i) => <img key={i} src={'/assets/hall/' + i + '.webp'} alt={w.name + ' on screen'} width="1600" height="1000" loading="lazy" />)}
          <h2>{w.name}</h2>
          <div><p>{w.text}{w.note ? <small> {w.note}</small> : null}</p>{w.href ? <a href={w.href} target="_blank" rel="noopener">{w.link}</a> : null}</div>
        </div></section>
      ))}

      <section className="hl-s hl-last"><div className="hl-t hl-w hl-e">
        <h2>The eighth is open</h2>
        <div><p>Seven openings hold finished work. This one is waiting for yours.</p>
          <a className="hl-mail" href={'mailto:' + site.email}>{site.email}</a>
          <nav aria-label="More"><a href={site.linkedin} target="_blank" rel="noopener">LinkedIn</a><a href={site.github} target="_blank" rel="noopener">GitHub</a><a href="/articles/">Writing</a><a href={site.pressUrl} target="_blank" rel="noopener">Press</a></nav></div>
      </div></section>

      <div className="hl-h" aria-live="off"><p><b>0</b> stalls</p><p><i>0.0</i> m²</p><small><span className="m">Drag on the floor to add your own</span><span className="t">Tap the floor to add your own</span></small></div>
      <div className="hl-g" aria-hidden="true" />
      <button type="button" className="hl-n" aria-pressed="false">Sound off</button>
      <nav className="hl-p" aria-label="Plan of the ceiling">
        {[...works, { r: 2, c: 1, name: 'Contact', open: true }].map((w, i) => <button key={w.name} type="button" data-i={i + 3} className={w.open ? 'open' : undefined} style={{ gridRow: w.r, gridColumn: w.c }}><span>{w.name}</span></button>)}
      </nav>
      <HallEngine />
    </div>
  );
}
