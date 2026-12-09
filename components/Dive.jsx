import { articles, site } from '../lib/content';
import { Mark } from './Icons';

const SERVICES = [
  ['Custom Creator applications', 'One architecture for the whole business, with forms, reports, roles and logic that match how you really work.', 'Zoho Creator, Deluge', 'creator deluge'],
  ['MRA e-invoicing', 'Invoicing that submits to the MRA inside the normal invoice flow, so nobody re-keys anything.', 'Zoho Books, Deluge', 'books mra deluge'],
  ['VAT returns', 'Returns generated in the MRA format straight from your books.', 'Zoho Books', 'books mra'],
  ['Workflow automation', 'Paper approvals turned into digital workflows that route themselves.', 'Zoho Flow, Deluge', 'flow deluge creator'],
  ['Integrations and extensions', 'Zoho apps connected to each other and to the systems around them, with serverless functions where Zoho stops.', 'Catalyst, APIs', 'catalyst apis creator crm books'],
  ['Performance', 'Caching and serverless reads so large datasets answer fast instead of hitting rate limits.', 'Catalyst', 'catalyst creator'],
];
const NODES = [
  ['creator', 'Creator', 320, 240, 1], ['deluge', 'Deluge', 320, 88, 0], ['books', 'Books', 92, 150, 0], ['mra', 'MRA', 92, 340, 0],
  ['crm', 'CRM', 200, 428, 0], ['flow', 'Flow', 548, 150, 0], ['catalyst', 'Catalyst', 548, 340, 0], ['apis', 'APIs', 440, 428, 0],
];
const EDGES = [['creator', 'deluge'], ['creator', 'books'], ['books', 'mra'], ['creator', 'crm'], ['creator', 'flow'], ['creator', 'catalyst'], ['catalyst', 'apis'], ['flow', 'deluge'], ['deluge', 'books']];
const NP = Object.fromEntries(NODES.map((n) => [n[0], [n[2], n[3]]]));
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

function Dive({ label }) {
  return (
    <button type="button" className="dive" data-go="next" aria-label={`Continue to ${label}`}>
      <span className="lb">{label}</span>
      <i data-anchor="" />
    </button>
  );
}

export default function DiveSite() {
  const list = articles.slice(0, 8);
  return (
    <div className="dv" id="dv">
      <div className="dv-spacer" id="dv-spacer" aria-hidden="true" />
      <div className="dv-stage" id="dv-stage">
        {/* 0 intro */}
        <section className="sc sc0" aria-label="Introduction">
          <div className="in">
            <span className="mark" aria-hidden="true"><Mark /></span>
            <div className="sts" data-n="2">
              <div className="st">
                <p className="lb rv">Digital Solutions Architect, Port Louis</p>
                <h1 className="giant sp ch">Amyaaz Aumeer</h1>
                <p className="lb rv hint">Scroll</p>
              </div>
              <div className="st">
                <h2 className="giant sp">Systems that run <em>your business</em><span className="pd rv" data-anchor="" /></h2>
                <p className="bd rv">Custom business applications built on Zoho for teams across the Middle East and Africa.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 1 about */}
        <section className="sc sc1" aria-label="About">
          <div className="in two">
            <figure className="pt">
              <img src="/assets/img/amyaaz-aumeer-portrait.webp" width="800" height="1000" alt="Amyaaz Aumeer" decoding="async" />
            </figure>
            <div className="sts" data-n="3">
              <div className="st">
                <p className="lb rv">About</p>
                <h2 className="big sp">I engineer what <em>does not exist yet.</em></h2>
              </div>
              <div className="st">
                <p className="lb rv">Digital Solutions Architect</p>
                <p className="lead rv">I&apos;m Amyaaz Aumeer, a digital solutions architect in Mauritius, specialised in the Zoho platform. I work on both sides of a transformation project: understanding the business problem and building the system that solves it.</p>
                <p className="bd rv">At MetaBox Technology, a certified Zoho partner in Mauritius, I work directly with businesses going through digital transformation. I am completing a BSc in Web and Multimedia Development at the University of Mauritius.</p>
              </div>
              <div className="st">
                <dl className="ledger rv">
                  <div><dt className="lb">Based in</dt><dd>Port Louis, Mauritius</dd></div>
                  <div><dt className="lb">Works at</dt><dd>MetaBox Technology</dd></div>
                  <div><dt className="lb">Certified</dt><dd>Zoho Creator Developer</dd></div>
                  <div><dt className="lb">Studying</dt><dd>BSc Web &amp; Multimedia, UoM</dd></div>
                </dl>
                <a className="tl rv" href={site.linkedin} target="_blank" rel="noopener">Connect on LinkedIn</a>
              </div>
            </div>
          </div>
          <Dive label="Services" />
        </section>

        {/* 2 services */}
        <section className="sc sc2" aria-label="Services" id="services">
          <div className="in two r">
            <div className="sts" data-n="6">
              {SERVICES.map((s, i) => (
                <div className="st" key={i}>
                  <p className="lb rv">{String(i + 1).padStart(2, '0')} / 06</p>
                  <h2 className="big sp">{s[0]}</h2>
                  <p className="bd rv">{s[1]}</p>
                  <p className="lb acc rv">{s[2]}</p>
                </div>
              ))}
            </div>
            <svg className="net" viewBox="0 0 640 480" role="img" aria-label="Diagram of how the Zoho apps connect around Creator">
              <g className="ed">
                {EDGES.map(([a, b]) => (
                  <line key={a + b} data-e={a + ' ' + b} x1={NP[a][0]} y1={NP[a][1]} x2={NP[b][0]} y2={NP[b][1]} pathLength="1" />
                ))}
              </g>
              <g className="nd">
                {NODES.map(([k, label, x, y, big]) => (
                  <g key={k} data-k={k} transform={`translate(${x} ${y})`} className={big ? 'big' : ''}>
                    <circle r={big ? 46 : 30} {...(big ? { 'data-anchor': '' } : {})} />
                    <text y={big ? 5 : 4} textAnchor="middle">{label}</text>
                  </g>
                ))}
              </g>
            </svg>
          </div>
        </section>

        {/* 3 process */}
        <section className="sc sc3" aria-label="How it works" id="process">
          <div className="in">
            <div className="sts" data-n="4">
              {STEPS.map((s, i) => (
                <div className="st stp" key={i}>
                  <span className="num rv" aria-hidden="true">{s[0]}</span>
                  <div className="stx">
                    <p className="lb rv">{i === 0 ? 'Four steps, one person accountable' : `Step ${i + 1} of 4`}</p>
                    <h2 className="giant sp">{s[1]}</h2>
                    <p className="lead rv">{s[2]}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <Dive label="Reach" />
        </section>

        {/* 4 reach */}
        <section className="sc sc4" aria-label="Where I work" id="reach">
          <div className="in two r">
            <div className="sts" data-n="2">
              <div className="st">
                <p className="lb rv">Where I work</p>
                <h2 className="big sp">Based in Mauritius. Delivering across the <em>Middle East and Africa.</em></h2>
                <ul className="fcs rv">
                  <li><b>UTC+4</b><span className="bd">The same time zone as the UAE.</span></li>
                  <li><b>+1 hour</b><span className="bd">Ahead of Riyadh, Doha and Nairobi.</span></li>
                  <li><b>Remote</b><span className="bd">Scoped, built and handed over online.</span></li>
                </ul>
              </div>
              <div className="st">
                <p className="lb rv">Local time, right now</p>
                <ol className="clock rv" id="rc-clock" aria-label="Local times against Port Louis" />
              </div>
            </div>
            <div className="mapw" id="rc-map" />
          </div>
        </section>

        {/* 5 proof */}
        <section className="sc sc5" aria-label="Credentials, press and writing" id="proof">
          <div className="in">
            <div className="sts" data-n="3">
              <div className="st">
                <p className="lb rv">On the record</p>
                <h2 className="giant sp acc">ZOHO</h2>
                <p className="lead rv">Amyaaz Aumeer, Certified Creator Developer, Associate. ID: ZCCA2474.</p>
                <p className="bd rv">Issued 21 Jan 2025 by Zoho. Valid for 2 years.</p>
                <a className="tl rv" href={site.certUrl} target="_blank" rel="noopener">Verify credential</a>
              </div>
              <div className="st">
                <p className="lb rv">Business Magazine, Mauritius</p>
                <h2 className="big sp">MetaBox Technology&nbsp;: quand les logiciels se parlent enfin.</h2>
                <a className="tl rv" href={site.pressUrl} target="_blank" rel="noopener">Read the feature</a>
              </div>
              <div className="st">
                <p className="lb rv">Writing</p>
                <ol className="index rv">
                  {list.map((a, i) => (
                    <li key={a.slug}><a href={`/articles/${a.slug}/`}><span className="lb">{String(i + 1).padStart(2, '0')}</span><span className="ti">{a.title}</span><span className="lb tg">{a.tag}</span></a></li>
                  ))}
                </ol>
                <a className="tl rv" href="/articles/">All articles</a>
              </div>
            </div>
          </div>
          <Dive label="Questions" />
        </section>

        {/* 6 questions */}
        <section className="sc sc6" aria-label="Questions" id="questions">
          <div className="in">
            <div className="sts" data-n="5">
              {FAQ.map((q, i) => (
                <div className="st" key={i}>
                  <p className="lb rv">Question {String(i + 1).padStart(2, '0')} / 05</p>
                  <h2 className="big sp">{q[0]}</h2>
                  <p className="lead rv">{q[1]}</p>
                </div>
              ))}
            </div>
          </div>
          <Dive label="Contact" />
        </section>

        {/* 7 contact */}
        <section className="sc sc7" aria-label="Contact" id="contact">
          <div className="in two">
            <div className="sts" data-n="1">
              <div className="st">
                <p className="lb rv">Write to me</p>
                <h2 className="giant sp">Tell me what you need <em>built.</em></h2>
                <p className="bd rv">A custom Creator app, a Deluge automation, an MRA e-invoicing integration or a full Zoho implementation. Based in Mauritius, available for local and remote projects.</p>
                <a className="mail rv" href={`mailto:${site.email}`}>{site.email}</a>
                <p className="lks rv">
                  <a href={site.linkedin} target="_blank" rel="noopener">LinkedIn</a>
                  <a href={site.github} target="_blank" rel="noopener">GitHub</a>
                  <a href={site.youtube} target="_blank" rel="noopener">YouTube</a>
                </p>
              </div>
            </div>
            <form className="cform" id="contact-form" name="contact" method="POST" action="/?sent=1#contact" data-netlify="true" data-netlify-honeypot="bot-field">
              <input type="hidden" name="form-name" value="contact" />
              <p className="hp"><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off" /></label></p>
              <div className="field"><input id="f-name" type="text" name="name" autoComplete="name" required maxLength={120} placeholder=" " /><label htmlFor="f-name">Name</label></div>
              <div className="field"><input id="f-email" type="email" name="email" autoComplete="email" required maxLength={200} placeholder=" " /><label htmlFor="f-email">Email</label></div>
              <div className="field"><input id="f-company" type="text" name="company" autoComplete="organization" maxLength={160} placeholder=" " /><label htmlFor="f-company">Company (optional)</label></div>
              <div className="field"><textarea id="f-msg" name="message" required maxLength={5000} placeholder=" " rows={2} /><label htmlFor="f-msg">What do you need built?</label></div>
              <button type="submit" className="send"><span>Send</span></button>
              <p className="form-status" id="form-status" role="status" aria-live="polite" />
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
