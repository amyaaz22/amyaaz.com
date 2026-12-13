import { articles, site } from '../lib/content';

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
export const CHIPS = [['about', 'About'], ['services', 'Services'], ['process', 'Process'], ['reach', 'Reach'], ['writing', 'Writing'], ['questions', 'Questions'], ['contact', 'Contact']];

export default function Panels() {
  const list = articles.slice(0, 8);
  return (
      <div className="pb-panels">
        <section className="pb-p" data-sec="about" aria-label="About">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk" data-no="01">About</p>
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
          <p className="kk" data-no="02">Services</p>
          <h2 className="hh">Six ways I <em>make systems talk.</em></h2>
          <ol className="pb-svc">
            {SERVICES.map((s, i) => (<li key={i} data-i={i} style={{ '--i': i }}><span className="kk">{String(i + 1).padStart(2, '0')}</span><b>{s[0]}</b><span className="bd">{s[1]}</span></li>))}
          </ol>
        </section>

        <section className="pb-p" data-sec="process" aria-label="How it works">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk" data-no="03">Four steps, one person accountable</p>
          <h2 className="hh">Scope. Architect. <em>Build. Hand over.</em></h2>
          <ol className="pb-steps">
            {STEPS.map((s, i) => (<li key={i} style={{ '--i': i }}><span className="num" aria-hidden="true">{s[0]}</span><div><b>{s[1]}</b><span className="bd">{s[2]}</span></div></li>))}
          </ol>
        </section>

        <section className="pb-p" data-sec="reach" aria-label="Where I work">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk" data-no="04">Where I work</p>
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
          <p className="kk" data-no="05">On the record</p>
          <h2 className="hh">Certified by Zoho. <em>Featured in the press.</em></h2>
          <div className="pb-two">
            <div className="pb-cert">
              <span className="cl">Credential</span>
              <p className="ct">Certified Creator Developer, Associate</p>
              <p className="cm">Amyaaz Aumeer. ID ZCCA2474. Issued 21 Jan 2025 by Zoho. Valid for 2 years.</p>
              <a className="pb-tl" href={site.certUrl} target="_blank" rel="noopener">Verify credential</a>
            </div>
            <div className="pb-press">
              <span className="cl">In the press</span>
              <p className="pq">MetaBox Technology&nbsp;: quand les logiciels se parlent enfin.</p>
              <p className="cm">Business Magazine, Mauritius</p>
              <a className="pb-tl" href={site.pressUrl} target="_blank" rel="noopener">Read the feature</a>
            </div>
          </div>
          <p className="kk" style={{ marginTop: 22 }}>Writing</p>
          <ol className="pb-idx">
            {list.map((a, i) => (<li key={a.slug} style={{ '--i': i }}><a href={`/articles/${a.slug}/`}><span className="kk">{String(i + 1).padStart(2, '0')}</span><span>{a.title}</span></a></li>))}
          </ol>
          <a className="pb-tl" href="/articles/">All articles</a>
        </section>

        <section className="pb-p" data-sec="questions" aria-label="Questions">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk" data-no="06">Questions</p>
          <h2 className="hh">Things people <em>ask first.</em></h2>
          <div className="pb-faq">
            {FAQ.map((q, i) => (<details key={i} open={i === 0}><summary>{q[0]}</summary><p className="bd">{q[1]}</p></details>))}
          </div>
        </section>

        <section className="pb-p" data-sec="contact" aria-label="Contact" id="contact">
          <button type="button" className="pb-x" aria-label="Close">Close</button>
          <p className="kk" data-no="07">Write to me</p>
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
  );
}
