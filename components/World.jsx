import { articles, site } from '../lib/content';
import { Mark } from './Icons';
import WorldEngine from './WorldEngine';

const SERVICES = [
  ['Custom Creator applications', 'One architecture for the whole business, with forms, reports, roles and logic that match how you really work.'],
  ['MRA e-invoicing', 'Invoicing that submits to the MRA inside the normal invoice flow, so nobody re-keys anything.'],
  ['VAT returns', 'Returns generated in the MRA format straight from your books.'],
  ['Workflow automation', 'Paper approvals turned into digital workflows that route themselves.'],
  ['Integrations and extensions', 'Zoho apps connected to each other and to the systems around them, with serverless functions where Zoho stops.'],
  ['Performance', 'Caching and serverless reads so large datasets answer fast instead of hitting rate limits.'],
];
const STEPS = [
  ['I', 'Scope', 'We talk through the problem and what done looks like.'],
  ['II', 'Architect', 'I design the data, the roles and the automations before building.'],
  ['III', 'Build', 'You see working screens early and often, not at the end.'],
  ['IV', 'Hand over', 'Documentation, training and support once it is live.'],
];
const FAQ = [
  ['Which Zoho products do you work with?', 'Zoho Creator is the core, with Deluge scripting, Zoho Flow automations and Catalyst serverless functions around it. I also connect Creator to Zoho Books and CRM.'],
  ['Can you extend a Zoho setup we already have?', 'Yes. I start by reading what exists, then extend it rather than rebuilding what already works.'],
  ['Do you work outside Mauritius?', 'Yes. Projects are scoped, built and handed over online, mainly for teams in the Middle East and Africa. Mauritius runs on UTC+4, the same as the UAE.'],
  ['Can you handle MRA e-invoicing?', 'Yes. I build it into the invoice flow so invoices submit as part of normal work.'],
  ['How does a project start?', 'Send a short note about the problem. I reply with questions and a proposed scope.'],
];
export const CHIPS = [['about', 'About'], ['services', 'Services'], ['process', 'Process'], ['reach', 'Reach'], ['writing', 'Writing'], ['questions', 'Questions'], ['pinball', 'Pinball'], ['rabita', 'Rabita'], ['oasis', 'Oasis'], ['contact', 'Contact']];

export default function World() {
  const list = articles.slice(0, 8);
  return (
    <div className="pb" id="pb">
      <canvas className="pb-gl" id="pb-gl" aria-hidden="true" />

      <div className="pb-ui">
        <span className="pb-mark" aria-hidden="true"><Mark /></span>
        <nav className="pb-chips" aria-label="Sections">
          {CHIPS.map(([id, label]) => (<button type="button" key={id} data-open={id}>{label}</button>))}
        </nav>
        <div className="pb-ctl">
          <button type="button" id="pb-mode" aria-label="Switch between demo and play">Tour</button>
          <span id="pb-hint">Drag to look. W A S D to walk.</span>
        </div>
      </div>

      <button type="button" className="wd-prompt" id="wd-prompt" hidden>Open</button>
      <div className="wd-hud" id="wd-hud" aria-hidden="true"><span>Eye height 1.65 m</span><span id="wd-dist">0 m walked</span></div>
      <div className="wd-stick" id="wd-stick" aria-hidden="true"><i /></div>
      <div className="pb-panels">
        <section className="pb-p" data-sec="about" aria-label="About">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk">About</p>
          <h2 className="hh">I engineer what <em>does not exist yet.</em></h2>
          <div className="pb-row">
            <img className="pb-face" src="/assets/img/amyaaz-aumeer-portrait.webp" width="800" height="1000" alt="Amyaaz Aumeer" decoding="async" loading="lazy" />
            <div>
              <p className="ld">I&apos;m Amyaaz Aumeer, a digital solutions architect in Mauritius, specialised in the Zoho platform. I work on both sides of a transformation project: understanding the business problem and building the system that solves it.</p>
              <p className="bd">At MetaBox Technology, a certified Zoho partner in Mauritius, I work directly with businesses going through digital transformation. I am completing a BSc in Web and Multimedia Development at the University of Mauritius.</p>
            </div>
          </div>
          <dl className="pb-led">
            <div><dt className="kk">Based in</dt><dd>Port Louis, Mauritius</dd></div>
            <div><dt className="kk">Works at</dt><dd>MetaBox Technology</dd></div>
            <div><dt className="kk">Certified</dt><dd>Zoho Creator Developer</dd></div>
            <div><dt className="kk">Studying</dt><dd>BSc Web &amp; Multimedia, UoM</dd></div>
          </dl>
          <a className="pb-tl" href={site.linkedin} target="_blank" rel="noopener">Connect on LinkedIn</a>
        </section>

        <section className="pb-p" data-sec="services" aria-label="Services">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk">Services</p>
          <h2 className="hh">Six ways I <em>make systems talk.</em></h2>
          <ol className="pb-svc">
            {SERVICES.map((s, i) => (<li key={i} data-i={i}><span className="kk">{String(i + 1).padStart(2, '0')}</span><b>{s[0]}</b><span className="bd">{s[1]}</span></li>))}
          </ol>
        </section>

        <section className="pb-p" data-sec="process" aria-label="How it works">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk">Four steps, one person accountable</p>
          <h2 className="hh">Scope. Architect. <em>Build. Hand over.</em></h2>
          <ol className="pb-steps">
            {STEPS.map((s, i) => (<li key={i}><span className="num" aria-hidden="true">{s[0]}</span><div><b>{s[1]}</b><span className="bd">{s[2]}</span></div></li>))}
          </ol>
        </section>

        <section className="pb-p" data-sec="reach" aria-label="Where I work">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk">Where I work</p>
          <h2 className="hh">Based in Mauritius. Delivering across the <em>Middle East and Africa.</em></h2>
          <ul className="pb-facts">
            <li><b>UTC+4</b><span className="bd">The same time zone as the UAE.</span></li>
            <li><b>+1 hour</b><span className="bd">Ahead of Riyadh, Doha and Nairobi.</span></li>
            <li><b>Remote</b><span className="bd">Scoped, built and handed over online.</span></li>
          </ul>
          <p className="kk">Local time, right now</p>
          <ol className="pb-clock" id="rc-clock" aria-label="Local times against Port Louis" />
        </section>

        <section className="pb-p" data-sec="writing" aria-label="Credentials, press and writing">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk">On the record</p>
          <h2 className="hh">Certified by Zoho. <em>Featured in the press.</em></h2>
          <p className="ld">Amyaaz Aumeer, Certified Creator Developer, Associate. ID: ZCCA2474. Issued 21 Jan 2025 by Zoho. Valid for 2 years.</p>
          <a className="pb-tl" href={site.certUrl} target="_blank" rel="noopener">Verify credential</a>
          <p className="bd">Business Magazine, Mauritius: MetaBox Technology&nbsp;: quand les logiciels se parlent enfin.</p>
          <a className="pb-tl" href={site.pressUrl} target="_blank" rel="noopener">Read the feature</a>
          <p className="kk" style={{ marginTop: 22 }}>Writing</p>
          <ol className="pb-idx">
            {list.map((a, i) => (<li key={a.slug}><a href={`/articles/${a.slug}/`}><span className="kk">{String(i + 1).padStart(2, '0')}</span><span>{a.title}</span></a></li>))}
          </ol>
          <a className="pb-tl" href="/articles/">All articles</a>
        </section>

        <section className="pb-p" data-sec="questions" aria-label="Questions">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk">Questions</p>
          <h2 className="hh">Things people <em>ask first.</em></h2>
          <div className="pb-faq">
            {FAQ.map((q, i) => (<details key={i} open={i === 0}><summary>{q[0]}</summary><p className="bd">{q[1]}</p></details>))}
          </div>
        </section>

        <section className="pb-p" data-sec="rabita" aria-label="Rabita Football Tournament">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk">Event I organised</p>
          <h2 className="hh">Rabita Football Tournament, <em>in the MES courtyard.</em></h2>
          <p className="ld">A small-sided tournament for two age groups, planned and laid out to scale before a ball was kicked.</p>
          <ul className="pb-facts">
            <li><b>8 to 11</b><span className="bd">3 v 3 plus a goalkeeper, on a 20 m zone.</span></li>
            <li><b>12 to 17</b><span className="bd">4 v 4 plus a goalkeeper, on a full 32 m pitch.</span></li>
          </ul>
          <p className="bd">The courtyard you are standing in is drawn at 1 m to 1 unit. Viewpoints in the original are estimated from venue photos, not surveyed.</p>
          <a className="pb-tl" href="https://rabita-pitch-walkthrough.vercel.app/" target="_blank" rel="noopener">Open the original walkthrough</a>
        </section>

        <section className="pb-p" data-sec="oasis" aria-label="Oasis Fair">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk">Event I organised</p>
          <h2 className="hh">Oasis Fair, <em>walked before it opened.</em></h2>
          <p className="ld">The fairground layout, built as a first-person walkthrough so organisers and exhibitors could see the space at real scale.</p>
          <a className="pb-tl" href="https://oasis-fair-walk.vercel.app/" target="_blank" rel="noopener">Open the original walkthrough</a>
        </section>

        <section className="pb-p wide" data-sec="pinball" aria-label="Pinball">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk">In the lobby</p>
          <iframe className="pb-frame" title="Pinball" data-src="/pinball/?nointro" loading="lazy" />
        </section>

        <section className="pb-p" data-sec="contact" aria-label="Contact" id="contact">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk">Write to me</p>
          <h2 className="hh">Tell me what you need <em>built.</em></h2>
          <p className="bd">A custom Creator app, a Deluge automation, an MRA e-invoicing integration or a full Zoho implementation. Based in Mauritius, available for local and remote projects.</p>
          <a className="pb-mail" href={`mailto:${site.email}`}>{site.email}</a>
          <form className="pb-form" id="contact-form" name="contact" method="POST" action="/?sent=1#contact" data-netlify="true" data-netlify-honeypot="bot-field">
            <input type="hidden" name="form-name" value="contact" />
            <p className="hp"><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off" /></label></p>
            <div className="fl"><input id="f-name" type="text" name="name" autoComplete="name" required maxLength={120} placeholder=" " /><label htmlFor="f-name">Name</label></div>
            <div className="fl"><input id="f-email" type="email" name="email" autoComplete="email" required maxLength={200} placeholder=" " /><label htmlFor="f-email">Email</label></div>
            <div className="fl"><textarea id="f-msg" name="message" required maxLength={5000} placeholder=" " rows={2} /><label htmlFor="f-msg">What do you need built?</label></div>
            <button type="submit" className="pb-send">Send</button>
            <p className="form-status" id="form-status" role="status" aria-live="polite" />
          </form>
          <p className="pb-lks"><a href={site.linkedin} target="_blank" rel="noopener">LinkedIn</a><a href={site.github} target="_blank" rel="noopener">GitHub</a><a href={site.youtube} target="_blank" rel="noopener">YouTube</a></p>
        </section>
      </div>

      <div className="pb-intro" id="pb-intro" aria-hidden="true">
        <svg viewBox="0 0 1000 1000" id="pi-svg">
          <defs>
            <filter id="pi-goo" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b" />
              <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" />
            </filter>
            <clipPath id="pi-clip"><circle id="pi-clipc" cx="500" cy="520" r="0" /></clipPath>
          </defs>
          <g id="pi-goo" filter="url(#pi-goo)" fill="#ea5a30">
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
        <button type="button" className="pb-skip" id="pb-skip">Skip</button>
      </div>
      <WorldEngine />
    </div>
  );
}
