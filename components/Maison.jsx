import { site } from '../lib/content';
import { Mark } from './Icons';
import MaisonEngine from './MaisonEngine';
import Panels, { CHIPS } from './Panels';

const NAMES = ['Ambre Noir', 'Safran Royal', 'Oud Impérial', 'Musc Méridien', "Bois d'Encre", 'Cardamome Sèche', 'Rose Attar'];

export default function Maison() {
  return (
    <>
      <div className="sc pb mz" id="sc">
        <img className="mz-img" id="mz-img" src="/assets/maison/shelf.jpg" alt="" decoding="async" fetchPriority="high" />
        <canvas className="sc-gl" id="sc-gl" aria-hidden="true" />
        <div className="mz-hit" id="mz-hit">
          {CHIPS.map(([id, label], i) => (
            <button type="button" key={id} data-open={id} data-i={i} aria-label={NAMES[i] + ', ' + label}><span>{NAMES[i]}</span></button>
          ))}
        </div>
        <div className="sc-seo">
          <h1>Amyaaz Aumeer, Digital Solutions Architect and Zoho Developer in Mauritius</h1>
          <p>Zoho Creator, Deluge, Zoho Flow and Catalyst systems for businesses in Mauritius, the Middle East and Africa. Write to {site.email}.</p>
        </div>
      </div>
      <div className="mz-ui">
        <a className="sc-mark" href={'mailto:' + site.email} aria-label="Write to Amyaaz Aumeer"><Mark /></a>
        <nav className="sc-chips" aria-label="Sections">
          {CHIPS.map(([id, label]) => (<button type="button" key={id} data-open={id}>{label}</button>))}
        </nav>
        <div className="mz-hint" id="mz-hint">Scroll</div>
      </div>
      <main className="mz-doc" id="mz-doc">
        <div className="mz-hero" id="mz-hero" aria-hidden="true" />
        <Panels />
      </main>
      <div className="mz-intro" id="mz-intro" aria-hidden="true">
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
          <g clipPath="url(#pi-clip)">
            <g id="pi-A" transform="translate(500 520) scale(3) translate(-100 -97)">
              <path fill="#ea5a30" fillRule="evenodd" d="M 77.476 71.750 C 65.521 95.263, 49.910 125.862, 42.786 139.750 L 29.833 165 44.908 165 L 59.983 165 65.500 154 C 68.534 147.950, 71.476 143, 72.038 143 C 73.792 143, 114.484 136.841, 114.802 136.528 C 115.214 136.121, 104.636 130.294, 92.257 124.107 L 82.013 118.988 90.743 101.494 C 95.545 91.872, 99.746 84, 100.078 84 C 100.411 84, 103.639 90.188, 107.252 97.750 C 110.865 105.313, 119.774 123.537, 127.051 138.250 L 140.281 165 155.222 165 L 170.164 165 155.709 136.750 C 147.759 121.213, 132.160 90.613, 121.044 68.750 C 109.928 46.887, 100.468 29, 100.023 29 C 99.577 29, 89.431 48.237, 77.476 71.750" />
            </g>
          </g>
        </svg>
      </div>
      <MaisonEngine />
    </>
  );
}
