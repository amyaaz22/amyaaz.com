import { site } from '../lib/content';
import { Mark } from './Icons';
import MaisonEngine from './MaisonEngine';
import Panels, { CHIPS } from './Panels';

const NAMES = ['Ambre Noir', 'Safran Royal', 'Oud Impérial', 'Musc Méridien', "Bois d'Encre", 'Cardamome Sèche', 'Rose Attar'];

export default function Maison() {
  return (
    <>
    <div className="mz-scroll" aria-hidden="true" />
    <div className="sc pb mz" id="sc">
      <img className="mz-img" id="mz-img" src="/assets/maison/shelf.jpg" alt="" decoding="async" fetchPriority="high" />
      <canvas className="sc-gl" id="sc-gl" aria-hidden="true" />
      <a className="sc-mark" href={'mailto:' + site.email} aria-label="Write to Amyaaz Aumeer"><Mark /></a>
      <div className="mz-hit" id="mz-hit">
        {CHIPS.map(([id, label], i) => (
          <button type="button" key={id} data-open={id} data-i={i} aria-label={NAMES[i] + ', ' + label}><span>{NAMES[i]}</span></button>
        ))}
      </div>
      <div className="mz-cap" id="mz-cap"><span className="mz-n" id="mz-n">01 / 07</span><h2 className="mz-t" id="mz-t">Ambre Noir</h2><button type="button" className="mz-o" id="mz-o">Open about</button></div>
      <div className="mz-hint" id="mz-hint">Scroll</div>
      <nav className="sc-chips" aria-label="Sections">
        {CHIPS.map(([id, label]) => (<button type="button" key={id} data-open={id}>{label}</button>))}
      </nav>
      <Panels />
      <div className="sc-seo">
        <h1>Amyaaz Aumeer, Digital Solutions Architect and Zoho Developer in Mauritius</h1>
        <p>Zoho Creator, Deluge, Zoho Flow and Catalyst systems for businesses in Mauritius, the Middle East and Africa. Write to {site.email}.</p>
      </div>
      <canvas className="mz-intro" id="mz-intro" aria-hidden="true" />
      <MaisonEngine />
    </div>
    </>
  );
}
