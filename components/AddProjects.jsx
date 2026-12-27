'use client';
import { useCallback, useEffect, useState } from 'react';

/* Adds, edits, orders and removes project folders in the site's own repository, straight from the browser.
   Nothing here works without a GitHub key that is allowed to write to it; the key stays on this device. */
const REPO = 'amyaaz22/amyaaz.com', DIR = 'content/projects', KEY = 'projects-key';
const EMPTY = { name: '', kind: 'Web app', year: String(new Date().getFullYear()), text: '', detail: '', who: 'Businesses', steps: '', hang: true, note: '', linkText: '', linkUrl: '' };
const parse = (s) => { const o = {}; s.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((l) => { const m = l.match(/^\s*([a-z]+)\s*:\s*(.*?)\s*$/i); if (m) o[m[1].toLowerCase()] = m[2]; }); const i = (o.link || '').lastIndexOf('|'); return { name: o.name || '', kind: o.kind || '', year: o.year || '', text: o.text || '', detail: o.detail || '', who: o.who || '', steps: (o.steps || '').split('|').map((x) => x.trim()).filter(Boolean).join('\n'), hang: !/^(no|false)$/i.test(o.hang || ''), note: o.note || '', linkText: i > 0 ? o.link.slice(0, i).trim() : '', linkUrl: (o.link || '').slice(i + 1).trim(), order: Number(o.order) || 9999 }; };
const one = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const write = (p) => [['name', p.name], ['kind', p.kind], ['year', p.year], ['order', p.order], ['text', p.text], ['detail', p.detail], ['who', p.who], ['steps', String(p.steps || '').split('\n').map(one).filter(Boolean).join(' | ')], ['note', p.note], ['link', p.linkUrl ? `${one(p.linkText) || 'Open it'} | ${one(p.linkUrl)}` : ''], ['hang', p.hang ? '' : 'no']].filter(([, v]) => one(v)).map(([k, v]) => `${k}: ${one(v)}`).join('\n') + '\n';
const slugify = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const text64 = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

async function shrink(file) {
  const bmp = await createImageBitmap(file), w = Math.min(2000, bmp.width), h = Math.round(bmp.height * w / bmp.width), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(bmp, 0, 0, w, h);
  const url = c.toDataURL('image/jpeg', 0.9); return { url, data: url.split(',')[1] };
}

export default function AddProjects({ branch }) {
  const [key, setKey] = useState(''), [open, setOpen] = useState(false), [list, setList] = useState(null), [form, setForm] = useState(null), [pic, setPic] = useState(null), [busy, setBusy] = useState(''), [err, setErr] = useState(''), [done, setDone] = useState(''), [gone, setGone] = useState(null);
  const api = useCallback(async (path, opt = {}, k = key) => {
    const r = await fetch(`https://api.github.com/repos/${REPO}/${path}`, { ...opt, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${k}`, ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });
    if (!r.ok) throw new Error(r.status === 401 ? 'GitHub did not accept that key. It may have expired.' : r.status === 403 || r.status === 404 ? 'That key cannot write to this site. Give it access to amyaaz.com with Contents set to Read and write.' : r.status === 409 || r.status === 422 ? 'The site changed while you were editing. Reload this page and try again.' : `GitHub answered with an error (${r.status}). Try again in a minute.`);
    return r.status === 204 ? null : r.json();
  }, [key]);
  const load = useCallback(async (k) => {
    const tree = await api(`git/trees/${encodeURIComponent(branch)}?recursive=1`, {}, k), dirs = {};
    tree.tree.filter((f) => f.type === 'blob' && f.path.startsWith(DIR + '/')).forEach((f) => { const [d, n] = f.path.slice(DIR.length + 1).split('/'); if (n) (dirs[d] ||= []).push({ ...f, n }); });
    const out = await Promise.all(Object.entries(dirs).filter(([, f]) => f.some((x) => x.n === 'info.txt')).map(async ([dir, files]) => { const b = await api(`git/blobs/${files.find((x) => x.n === 'info.txt').sha}`, {}, k); return { dir, files, ...parse(text64(b.content)) }; }));
    setList(out.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)));
  }, [api, branch]);
  const enter = useCallback(async (k) => { setErr(''); setBusy('Opening'); try { await load(k); setKey(k); setOpen(true); try { localStorage.setItem(KEY, k); } catch (e) {} } catch (e) { setErr(e.message); } setBusy(''); }, [load]);
  useEffect(() => { let k = ''; try { k = localStorage.getItem(KEY) || ''; } catch (e) {} if (k) { setKey(k); enter(k); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* every change is one commit, so it can always be undone */
  const save = async (message, changes) => {
    const ref = await api(`git/ref/heads/${branch}`), head = await api(`git/commits/${ref.object.sha}`), tree = [];
    for (const c of changes) { if (c.del) tree.push({ path: c.path, mode: '100644', type: 'blob', sha: null }); else if (c.base64) { const b = await api('git/blobs', { method: 'POST', body: JSON.stringify({ content: c.base64, encoding: 'base64' }) }); tree.push({ path: c.path, mode: '100644', type: 'blob', sha: b.sha }); } else tree.push({ path: c.path, mode: '100644', type: 'blob', content: c.text }); }
    const t = await api('git/trees', { method: 'POST', body: JSON.stringify({ base_tree: head.tree.sha, tree }) }), m = await api('git/commits', { method: 'POST', body: JSON.stringify({ message, tree: t.sha, parents: [ref.object.sha] }) });
    await api(`git/refs/heads/${branch}`, { method: 'PATCH', body: JSON.stringify({ sha: m.sha }) });
  };
  const act = async (label, message, changes, said) => { setErr(''); setDone(''); setBusy(label); try { await save(message, changes); await load(key); setDone(said); setForm(null); setPic(null); setGone(null); } catch (e) { setErr(e.message); } setBusy(''); };
  const put = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const choose = async (e) => { const f = e.target.files[0]; if (!f) return; setErr(''); try { setPic(await shrink(f)); } catch (x) { setErr('That picture could not be opened. Try a PNG or JPG.'); } };
  const submit = async (e) => {
    e.preventDefault(); const p = form, isNew = !p.dir, dir = p.dir || slugify(p.name);
    if (!dir) return setErr('Give the project a name.'); if (isNew && list.some((x) => x.dir === dir)) return setErr('There is already a project with that name.');
    if (p.linkUrl && !/^https?:\/\/\S+$/.test(p.linkUrl.trim())) return setErr('The address should start with https://');
    if (p.hang && !one(p.steps) && !pic && !(p.files || []).some((f) => /\.(png|jpe?g|webp)$/i.test(f.n))) return setErr('Add a screenshot, or write the steps it follows.');
    const order = isNew ? Math.max(0, ...list.filter((x) => x.order < 9999).map((x) => x.order)) + 10 : p.order, c = [{ path: `${DIR}/${dir}/info.txt`, text: write({ ...p, order }) }];
    if (pic) { (p.files || []).filter((f) => /\.(png|jpe?g|webp)$/i.test(f.n) && f.n !== '1.jpg').forEach((f) => c.push({ path: f.path, del: true })); c.push({ path: `${DIR}/${dir}/1.jpg`, base64: pic.data }); }
    await act('Saving', `${isNew ? 'Add' : 'Update'} project: ${one(p.name)}`, c, `${one(p.name)} is saved. The site rebuilds itself in a minute or two.`);
  };
  const move = (i, d) => { const a = [...list], [x] = a.splice(i, 1); a.splice(i + d, 0, x); act('Moving', `Reorder projects: ${x.name}`, a.map((p, n) => ({ p, order: (n + 1) * 10 })).filter(({ p, order }) => p.order !== order).map(({ p, order }) => ({ path: `${DIR}/${p.dir}/info.txt`, text: write({ ...p, order }) })), `${x.name} is moved.`); };
  const remove = (p) => act('Removing', `Remove project: ${p.name}`, p.files.map((f) => ({ path: f.path, del: true })), `${p.name} is removed.`);

  return (
    <main className="ad">
      <h1>Projects</h1>
      <p role="status" className="ad-s">{busy ? busy + '…' : done}</p>{err ? <p role="alert" className="ad-e">{err}</p> : null}
      {!open ? (
        <form onSubmit={(e) => { e.preventDefault(); enter(key.trim()); }}>
          <label>GitHub key<input type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" required /></label>
          <button disabled={!!busy}>Open</button>
          <p>You need this once per device. On GitHub, create a <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">fine-grained token</a>, choose only the amyaaz.com repository, and set Contents to Read and write. The key is kept in this browser and sent only to GitHub.</p>
        </form>
      ) : form ? (
        <form onSubmit={submit}>
          <label className="ad-p">{pic ? <img src={pic.url} alt="Your screenshot" /> : <span>{form.dir ? 'Replace the screenshot' : 'Choose a screenshot'}</span>}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={choose} /></label>
          <small>Wide screenshots look best. Check it shows no client names, phone numbers or private data.</small>
          <label>Name<input value={form.name} onChange={put('name')} required maxLength={60} /></label>
          <label>What it does, in one sentence<textarea value={form.text} onChange={put('text')} required maxLength={160} rows={2} /></label>
          <div className="ad-r"><label>Kind<input list="ad-k" value={form.kind} onChange={put('kind')} required maxLength={30} /></label><label>Year<input value={form.year} onChange={put('year')} inputMode="numeric" maxLength={4} /></label></div>
          <datalist id="ad-k">{[...new Set(list.map((p) => p.kind))].map((k) => <option key={k} value={k} />)}</datalist>
          <div className="ad-r"><label>Link, if it is public<input type="url" value={form.linkUrl} onChange={put('linkUrl')} placeholder="https://" /></label><label>Words for the link<input value={form.linkText} onChange={put('linkText')} placeholder="Open it" maxLength={40} /></label></div>
          <label>Small note<input value={form.note} onChange={put('note')} placeholder="Sample data." maxLength={60} /></label>
          <label>One more sentence, if it needs it<textarea value={form.detail} onChange={put('detail')} maxLength={200} rows={2} /></label>
          <label>Who it is for<input list="ad-w" value={form.who} onChange={put('who')} required maxLength={24} /></label><datalist id="ad-w">{[...new Set(list.map((p) => p.who).filter(Boolean))].map((k) => <option key={k} value={k} />)}</datalist>
          <small>Projects for the same people are joined into one constellation. A new name starts a new one.</small>
          <label>Steps, one per line, if there is no screenshot<textarea value={form.steps} onChange={put('steps')} rows={4} placeholder={'Invoice saved\nSent to the MRA'} /></label>
          <label className="ad-c"><input type="checkbox" checked={form.hang} onChange={put('hang')} /> Show it on the site</label>
          <div className="ad-b"><button disabled={!!busy}>{form.dir ? 'Save changes' : 'Add project'}</button><button type="button" className="q" onClick={() => { setForm(null); setPic(null); setErr(''); }}>Cancel</button></div>
        </form>
      ) : (
        <>
          <button onClick={() => { setForm(EMPTY); setDone(''); setErr(''); }}>Add a project</button>
          <ol>{(list || []).map((p, i) => (
            <li key={p.dir}><div><b>{p.name}</b><span>{p.kind}{p.who ? `, for ${p.who}` : ''}{p.hang ? '' : ', hidden'}</span></div>
              {gone === p.dir ? <div className="ad-b"><button className="q" disabled={!!busy} onClick={() => remove(p)}>Yes, remove it</button><button className="q" onClick={() => setGone(null)}>Keep it</button></div>
                : <div className="ad-b"><button className="q" disabled={!!busy || !i} onClick={() => move(i, -1)} aria-label={`Move ${p.name} up`}>Up</button><button className="q" disabled={!!busy || i === list.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${p.name} down`}>Down</button><button className="q" onClick={() => { setForm(p); setDone(''); }} aria-label={`Edit ${p.name}`}>Edit</button><button className="q" onClick={() => setGone(p.dir)} aria-label={`Remove ${p.name}`}>Remove</button></div>}
            </li>))}</ol>
          <button className="q" onClick={() => { try { localStorage.removeItem(KEY); } catch (e) {} setKey(''); setOpen(false); setList(null); setDone(''); }}>Forget the key on this device</button>
        </>
      )}
    </main>
  );
}
