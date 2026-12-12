import { site } from '../lib/content';
import { Mark } from './Icons';
import ScentEngine from './ScentEngine';

export default function Scent() {
  return (
    <div className="sc" id="sc">
      <canvas className="sc-gl" id="sc-gl" aria-hidden="true" />
      <a className="sc-mark" href={'mailto:' + site.email} aria-label="Write to Amyaaz Aumeer"><Mark /></a>
      <div className="sc-dots" id="sc-dots" role="group" aria-label="Scenes" />
      <div className="sc-seo">
        <h1>Amyaaz Aumeer, Digital Solutions Architect and Zoho Developer in Mauritius</h1>
        <p>Zoho Creator, Deluge, Zoho Flow and Catalyst systems for businesses in Mauritius, the Middle East and Africa. Write to {site.email}.</p>
      </div>
      <ScentEngine />
    </div>
  );
}
