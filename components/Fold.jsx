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
  ['creator', 'Creator', 320, 240, 1],
  ['deluge', 'Deluge', 320, 88, 0],
  ['books', 'Books', 92, 150, 0],
  ['mra', 'MRA', 92, 340, 0],
  ['crm', 'CRM', 200, 428, 0],
  ['flow', 'Flow', 548, 150, 0],
  ['catalyst', 'Catalyst', 548, 340, 0],
  ['apis', 'APIs', 440, 428, 0],
];
const EDGES = [
  ['creator', 'deluge'], ['creator', 'books'], ['books', 'mra'], ['creator', 'crm'], ['creator', 'flow'],
  ['creator', 'catalyst'], ['catalyst', 'apis'], ['flow', 'deluge'], ['deluge', 'books'],
];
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

const CHAPTERS = [
  ['cover', 'Introduction'],
  ['about', 'About'],
  ['services', 'Services'],
  ['process', 'Process'],
  ['reach', 'Reach'],
  ['proof', 'Credentials'],
  ['writing', 'Writing'],
  ['questions', 'Questions'],
  ['contact', 'Contact'],
];

function Grid() {
  return (
    <div className="gr" aria-hidden="true">
      <i className="v1" />
      <i className="v2" />
      <i className="h1" />
      <i className="h2" />
      <b className="n1" />
      <b className="n2" />
      <b className="n3" />
      <b className="n4" />
    </div>
  );
}

function Head({ n, label }) {
  return (
    <div className="rh">
      <span className="rh-n">{String(n).padStart(2, '0')}</span>
      <span className="rh-t">{label}</span>
    </div>
  );
}

export default function Fold() {
  const list = articles.slice(0, 8);
  return (
    <div className="fd" id="fd">
      <div className="fd-spacer" id="fd-spacer" aria-hidden="true" />
      <div className="fd-stage" id="fd-stage">
        <div className="fd-back" aria-hidden="true" />
        <div className="fd-chs" id="fd-chs">
          {/* 00 cover */}
          <section className="ch ch-cover" id="top" data-ch="cover" aria-label="Introduction">
            <Grid />
            <Head n={0} label="Introduction" />
            <div className="ct">
              <p className="lb cv-role">Digital Solutions Architect</p>
              <h1 className="cv-name">
                <span>Amyaaz</span>
                <span>Aumeer</span>
              </h1>
              <p className="cv-line">Systems that run your business.</p>
              <div className="cv-foot">
                <p className="bd">Custom business applications built on Zoho for teams across the Middle East and Africa.</p>
                <a className="btn" href="#contact" data-go="contact">Start a project</a>
              </div>
            </div>
          </section>

          {/* 01 about */}
          <section className="ch ch-about" id="about" data-ch="about" aria-label="About">
            <Grid />
            <Head n={1} label="About" />
            <div className="ct">
              <figure className="ab-photo">
                <img src="/assets/img/amyaaz-aumeer-portrait.webp" width="800" height="1000" alt="Amyaaz Aumeer" decoding="async" />
                <figcaption className="lb">Port Louis, Mauritius</figcaption>
              </figure>
              <div className="ab-text">
                <h2 className="hd">I engineer what <em>does not exist yet.</em></h2>
                <p className="bd ab-p ab-p1">I&apos;m Amyaaz Aumeer, a digital solutions architect in Mauritius, specialised in the Zoho platform. I work on both sides of a transformation project: understanding the business problem and building the system that solves it.</p>
                <p className="bd ab-p ab-p2">At MetaBox Technology, a certified Zoho partner in Mauritius, I work directly with businesses going through digital transformation. I am completing a BSc in Web and Multimedia Development at the University of Mauritius.</p>
                <dl className="ledger">
                  <div style={{ '--i': 0 }}><dt className="lb">Based in</dt><dd>Port Louis, Mauritius</dd></div>
                  <div style={{ '--i': 1 }}><dt className="lb">Works at</dt><dd>MetaBox Technology</dd></div>
                  <div style={{ '--i': 2 }}><dt className="lb">Certified</dt><dd>Zoho Creator Developer</dd></div>
                  <div style={{ '--i': 3 }}><dt className="lb">Studying</dt><dd>BSc Web &amp; Multimedia, UoM</dd></div>
                </dl>
                <a className="tl" href={site.linkedin} target="_blank" rel="noopener">Connect on LinkedIn</a>
              </div>
            </div>
          </section>

          {/* 02 services : system map */}
          <section className="ch ch-services" id="services" data-ch="services" data-steps="6" aria-label="Services">
            <Grid />
            <Head n={2} label="Services" />
            <div className="ct">
              <div className="sv-l">
                <h2 className="hd">Systems your team <em>actually uses.</em></h2>
                <ol className="sv-list">
                  {SERVICES.map((s, i) => (
                    <li key={i} data-i={i} data-n={s[3]}>
                      <button type="button" className="sv-b" data-step={i}>
                        <span className="sv-no">{String(i + 1).padStart(2, '0')}</span>
                        <span className="sv-ti">{s[0]}</span>
                      </button>
                      <div className="sv-more">
                        <div>
                          <p className="bd">{s[1]}</p>
                          <p className="lb">{s[2]}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="sv-r">
                <svg className="map" viewBox="0 0 640 480" role="img" aria-label="Diagram of how the Zoho apps connect around Creator">
                  <g className="ed">
                    {EDGES.map(([a, b]) => (
                      <line key={a + b} data-e={a + ' ' + b} x1={NP[a][0]} y1={NP[a][1]} x2={NP[b][0]} y2={NP[b][1]} pathLength="1" />
                    ))}
                  </g>
                  <g className="nd">
                    {NODES.map(([k, label, x, y, big]) => (
                      <g key={k} data-k={k} transform={`translate(${x} ${y})`} className={big ? 'big' : ''}>
                        <circle r={big ? 46 : 30} />
                        <text y={big ? 5 : 4} textAnchor="middle">{label}</text>
                      </g>
                    ))}
                  </g>
                </svg>
              </div>
            </div>
          </section>

          {/* 03 process : rail */}
          <section className="ch ch-process" id="process" data-ch="process" data-steps="4" aria-label="How it works">
            <Grid />
            <Head n={3} label="Process" />
            <div className="ct">
              <div className="pr-top">
                <h2 className="hd">Four steps, <em>one person</em> accountable.</h2>
                <p className="bd">From the first conversation to the day your team is using it, the same person scopes, designs, builds and hands over.</p>
              </div>
              <div className="pr-stage">
                {STEPS.map((s, i) => (
                  <article key={i} className="pr-step" data-i={i}>
                    <span className="pr-no" aria-hidden="true">{s[0]}</span>
                    <h3>{s[1]}</h3>
                    <p className="bd">{s[2]}</p>
                  </article>
                ))}
              </div>
              <ol className="pr-rail">
                {STEPS.map((s, i) => (
                  <li key={i} data-i={i}>
                    <button type="button" data-step={i}><i /><span className="lb">{s[0]}</span><b>{s[1]}</b></button>
                  </li>
                ))}
                <span className="pr-fill" aria-hidden="true" />
              </ol>
            </div>
          </section>

          {/* 04 reach : map and clocks */}
          <section className="ch ch-reach" id="reach" data-ch="reach" aria-label="Where I work">
            <Grid />
            <Head n={4} label="Reach" />
            <div className="ct">
              <div className="rc-l">
                <h2 className="hd">Based in Mauritius. Delivering across the <em>Middle East and Africa.</em></h2>
                <ul className="rc-facts">
                  <li><b>UTC+4</b><span className="bd">The same time zone as the UAE.</span></li>
                  <li><b>+1 hour</b><span className="bd">Ahead of Riyadh, Doha and Nairobi.</span></li>
                  <li><b>Remote</b><span className="bd">Scoped, built and handed over online.</span></li>
                </ul>
                <ol className="rc-clock" id="rc-clock" aria-label="Local times against Port Louis" />
              </div>
              <div className="rc-r" id="rc-map" />
            </div>
          </section>

          {/* 05 proof : tri-fold card */}
          <section className="ch ch-proof" id="proof" data-ch="proof" aria-label="Credentials and press">
            <Grid />
            <Head n={5} label="Credentials" />
            <div className="ct">
              <h2 className="hd pf-h">On the <em>record.</em></h2>
              <div className="tf">
                <div className="tf-p tf-l">
                  <div className="face f">
                    <p className="lb">Credential</p>
                    <p className="tf-z">ZOHO</p>
                    <p className="tf-id lb">ID: ZCCA2474</p>
                    <h3>Amyaaz Aumeer</h3>
                    <p className="bd">Certified Creator Developer, Associate</p>
                  </div>
                  <div className="face b">
                    <span className="tf-mark"><Mark /></span>
                    <p className="lb">Keep scrolling</p>
                  </div>
                </div>
                <div className="tf-p tf-c">
                  <div className="face f">
                    <p className="lb">Business Magazine, Mauritius</p>
                    <h3>MetaBox Technology&nbsp;: quand les logiciels se parlent enfin.</h3>
                    <a className="tl" href={site.pressUrl} target="_blank" rel="noopener">Read the feature</a>
                  </div>
                </div>
                <div className="tf-p tf-r">
                  <div className="face f">
                    <dl className="ledger ledger-s">
                      <div><dt className="lb">Issued</dt><dd>21 Jan 2025</dd></div>
                      <div><dt className="lb">Validity</dt><dd>2 years</dd></div>
                      <div><dt className="lb">Issued by</dt><dd>Zoho</dd></div>
                    </dl>
                    <a className="tl" href={site.certUrl} target="_blank" rel="noopener">Verify credential</a>
                  </div>
                  <div className="face b">
                    <h2 className="hd">On the <em>record.</em></h2>
                    <p className="lb">Credentials and press</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 06 writing : index */}
          <section className="ch ch-writing" id="writing" data-ch="writing" aria-label="Articles">
            <Grid />
            <Head n={6} label="Writing" />
            <div className="ct">
              <div className="wr-l">
                <h2 className="hd">Articles on building with the <em>Zoho stack.</em></h2>
                <a className="tl" href="/articles/">All articles</a>
              </div>
              <ol className="wr-list">
                {list.map((a, i) => (
                  <li key={a.slug} style={{ '--i': i }} data-i={i}>
                    <a href={`/articles/${a.slug}/`}>
                      <span className="wr-no lb">{String(i + 1).padStart(2, '0')}</span>
                      <span className="wr-ti">{a.title}</span>
                      <span className="wr-tg lb">{a.tag}</span>
                      <span className="wr-rt lb">{a.readTime}</span>
                      <span className="wr-ex bd">{a.excerpt}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* 07 questions : console */}
          <section className="ch ch-questions" id="questions" data-ch="questions" data-steps="5" aria-label="Questions">
            <Grid />
            <Head n={7} label="Questions" />
            <div className="ct">
              <div className="qa-l">
                <h2 className="hd">Before <em>you write.</em></h2>
                <ol className="qa-list">
                  {FAQ.map((q, i) => (
                    <li key={i} data-i={i}>
                      <button type="button" data-step={i}><span className="lb">{String(i + 1).padStart(2, '0')}</span><span>{q[0]}</span></button>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="qa-r">
                {FAQ.map((q, i) => (
                  <article key={i} data-i={i} className="qa-a">
                    <p className="lb">Answer {String(i + 1).padStart(2, '0')}</p>
                    <h3>{q[0]}</h3>
                    <p className="bd">{q[1]}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* 08 contact */}
          <section className="ch ch-contact" id="contact" data-ch="contact" aria-label="Contact">
            <Grid />
            <Head n={8} label="Contact" />
            <div className="ct">
              <div className="ct-l">
                <h2 className="hd">Tell me what you need <em>built.</em></h2>
                <p className="bd">A custom Creator app, a Deluge automation, an MRA e-invoicing integration or a full Zoho implementation. Based in Mauritius, available for local and remote projects.</p>
                <ul className="ct-links">
                  <li><span className="lb">Letter</span><a href={`mailto:${site.email}`}>{site.email}</a></li>
                  <li><span className="lb">LinkedIn</span><a href={site.linkedin} target="_blank" rel="noopener">linkedin.com/in/amyaaz-aumeer</a></li>
                  <li><span className="lb">GitHub</span><a href={site.github} target="_blank" rel="noopener">github.com/amyaaz22</a></li>
                  <li><span className="lb">YouTube</span><a href={site.youtube} target="_blank" rel="noopener">youtube.com/@AmyaazAumeer</a></li>
                </ul>
              </div>
              <form className="cform" id="contact-form" name="contact" method="POST" action="/?sent=1#contact" data-netlify="true" data-netlify-honeypot="bot-field">
                <input type="hidden" name="form-name" value="contact" />
                <p className="hp"><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off" /></label></p>
                <div className="field"><input id="f-name" type="text" name="name" autoComplete="name" required maxLength={120} placeholder=" " /><label htmlFor="f-name">Name</label></div>
                <div className="field"><input id="f-email" type="email" name="email" autoComplete="email" required maxLength={200} placeholder=" " /><label htmlFor="f-email">Email</label></div>
                <div className="field"><input id="f-company" type="text" name="company" autoComplete="organization" maxLength={160} placeholder=" " /><label htmlFor="f-company">Company (optional)</label></div>
                <div className="field"><textarea id="f-msg" name="message" required maxLength={5000} placeholder=" " rows={3} /><label htmlFor="f-msg">What do you need built?</label></div>
                <button type="submit" className="btn"><span>Send</span></button>
                <p className="form-status" id="form-status" role="status" aria-live="polite" />
              </form>
            </div>
          </section>
        </div>

        <div className="fd-fold" id="fd-fold" aria-hidden="true"><div className="fd-fold-in" id="fd-fold-in" /></div>
        <div className="fd-dim" id="fd-dim" aria-hidden="true" />

        <header className="fd-bar">
          <a className="fd-logo" href="#top" data-go="cover" aria-label="Amyaaz Aumeer, back to the start"><Mark /></a>
          <div className="fd-tools">
            <span className="fd-time lb" id="fd-time" aria-label="Time in Port Louis" />
            <button className="fd-theme" id="fd-theme" type="button" aria-label="Switch theme">
              <svg className="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" /></svg>
              <svg className="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7z" /></svg>
            </button>
          </div>
        </header>

        <nav className="fd-rail" id="fd-rail" aria-label="Sections">
          {CHAPTERS.map(([id, label], i) => (
            <a key={id} href={`#${id}`} data-go={id} data-i={i}><span className="lb">{label}</span><i /></a>
          ))}
        </nav>

        <div className="fd-foot">
          <span className="fd-hint lb" id="fd-hint">Scroll to unfold</span>
          <span className="fd-count lb" id="fd-count">01 / 09</span>
        </div>
      </div>
    </div>
  );
}
